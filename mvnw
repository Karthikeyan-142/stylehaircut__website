#!/bin/sh
# ----------------------------------------------------------------------------
# StyleCut - Maven Wrapper Delegation Script for Linux / Mac
# ----------------------------------------------------------------------------

DIR="$(cd "$(dirname "$0")" && pwd)"
if [ -x "$DIR/tools/apache-maven-3.9.9/bin/mvn" ]; then
    exec "$DIR/tools/apache-maven-3.9.9/bin/mvn" "$@"
else
    exec mvn "$@"
fi
