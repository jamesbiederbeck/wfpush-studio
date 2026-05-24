#!/bin/bash
curl 'http://192.168.88.134:8080/install' \
  -H 'Authorization: Bearer 845324' \
  -F "apk=@$(dirname "$0")/fixtures/helloworld/build/helloworld.apk;type=application/vnd.android.package-archive" \
  -F 'slug=helloworld_sample' \
  --insecure
