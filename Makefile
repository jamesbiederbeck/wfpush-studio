APP_ID = xyz.hiddencove.wfpush
APK = watchapp/build/outputs/apk/debug/watchapp-debug.apk

DEVICE ?= $(or $(ANDROID_DEVICE),192.168.88.134:34905)
ADB = ../platform-tools/adb

all: $(APK)

editor/node_modules/.package-lock.json:
	cd editor && npm install

watchapp/src/main/assets/editor/bundle.js: editor/node_modules/.package-lock.json $(shell find editor/src -type f)
	cd editor && npm run build

KT_SRC := $(shell find watchapp/src -name "*.kt")
GRADLE_CONFIG := $(shell find . -name "*.kts" -o -name "*.toml" -o -name "gradle.properties" | grep -v /build/ | grep -v /.gradle/)

$(APK): watchapp/src/main/assets/editor/bundle.js $(KT_SRC) $(GRADLE_CONFIG)
	./gradlew assembleDebug

install: $(APK)
	$(ADB) connect $(DEVICE)
	$(ADB) -s $(DEVICE) install -r $(APK)

run: install
	$(ADB) -s $(DEVICE) shell monkey -p $(APP_ID) -c android.intent.category.LAUNCHER 1

clean:
	./gradlew clean
	rm -rf watchapp/src/main/assets/editor
