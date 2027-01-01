#!/bin/sh
# Builds dist/release/: one archive per platform, plus checksums. Usage: ./release.sh v0.1.0
# Needs a Mac with Blood, lld and Docker, which is only used to fetch musl and libgcc for the Linux links.
set -eu
cd "$(dirname "$0")"
VERSION=${1:?usage: ./release.sh VERSION}
export PATH="$HOME/.blood/bin:$PATH"
BLOOD_HOME=$(dirname "$(realpath "$(command -v blood)")")
CLANG=${BLOOD_CC:-$(command -v clang)}
OUT=$PWD/dist/release
rm -rf "$OUT"
mkdir -p "$OUT/musl"

docker run --rm -v "$OUT/musl:/out" ubuntu:24.04 sh -euc '
  case $(dpkg --print-architecture) in
    arm64) other=amd64 url=http://archive.ubuntu.com/ubuntu ;;
    *) other=arm64 url=http://ports.ubuntu.com/ubuntu-ports ;;
  esac
  sed -i "s/^Types:/Architectures: $(dpkg --print-architecture)\nTypes:/" /etc/apt/sources.list.d/ubuntu.sources
  dpkg --add-architecture $other
  echo "deb [arch=$other signed-by=/usr/share/keyrings/ubuntu-archive-keyring.gpg] $url noble main universe" > /etc/apt/sources.list.d/other.list
  apt-get -qq update
  cd /tmp
  apt-get -qq download musl-dev:arm64 musl-dev:amd64 libgcc-13-dev:arm64 libgcc-13-dev:amd64
  for deb in *.deb; do dpkg -x "$deb" /out; done
' >&2

pack() { # TARGET PLATFORM
  dir=$OUT/$2
  mkdir "$dir"
  # Blood assumes AVX2 on x86-64, which older machines and some virtual ones lack.
  case $1 in x86_64*) cpu=generic ;; *) cpu= ;; esac
  cc=
  case $1 in *musl)
    # Blood passes musl's folder to Clang but has no setting for libgcc's.
    gcc=$OUT/musl/usr/lib/gcc/${1%%-*}-linux-gnu/13
    cc=$OUT/musl/clang
    printf '#!/bin/sh\nexec "%s" -Wno-unused-command-line-argument -B"%s" -L"%s" "$@"\n' "$CLANG" "$gcc" "$gcc" > "$cc"
    chmod +x "$cc" ;;
  esac
  env ${cpu:+BLOOD_CPU=$cpu} ${cc:+"BLOOD_CC=$cc"} BLOOD_MUSL_SYSROOT="$OUT/musl" blood build cli.main --release --target "$1" -o "$dir/pele"
  cp LICENSE README.md THIRD-PARTY-NOTICES.md "$dir/"
  # The binary contains parts of Blood's standard library and, on Linux, musl.
  mkdir "$dir/licenses"
  cp "$BLOOD_HOME/LICENSE" "$dir/licenses/blood.txt"
  cp "$BLOOD_HOME/THIRD-PARTY-NOTICES.md" "$dir/licenses/blood-third-party.md"
  cp "$BLOOD_HOME/UNICODE-LICENSE.txt" "$dir/licenses/unicode.txt"
  case $1 in *musl) cp "$OUT/musl/usr/share/doc/musl-dev/copyright" "$dir/licenses/musl.txt" ;; esac
  COPYFILE_DISABLE=1 tar --no-xattrs -czf "$OUT/pele-$VERSION-$2.tar.gz" -C "$dir" .
  rm -r "$dir"
}

pack aarch64-apple-darwin darwin-arm64
pack x86_64-apple-darwin darwin-x64
pack aarch64-unknown-linux-musl linux-arm64
pack x86_64-unknown-linux-musl linux-x64
rm -rf "$OUT/musl"
cd "$OUT"
shasum -a 256 ./*.tar.gz | sed 's# \./# #' > checksums.txt
ls -l
