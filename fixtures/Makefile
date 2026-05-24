SHELL := /bin/bash

# Pin exact build-tools version to prevent golden-file drift
BUILD_TOOLS := /usr/lib/android-sdk/build-tools/33.0.1
ANDROID_JAR := /usr/lib/android-sdk/platforms/android-33/android.jar
AAPT2      := $(BUILD_TOOLS)/aapt2
APKSIGNER  := $(BUILD_TOOLS)/apksigner
ZIPALIGN   := $(BUILD_TOOLS)/zipalign

SRC        := helloworld
BUILD_DIR  := $(SRC)/build
RES_DIR    := $(SRC)/res
BINARY_DIR := $(SRC)/binary

COMPILED_DIR  := $(BUILD_DIR)/compiled
LINKED_APK    := $(BUILD_DIR)/helloworld-unaligned.apk
ALIGNED_APK   := $(BUILD_DIR)/helloworld-aligned.apk
SIGNED_APK    := $(BUILD_DIR)/helloworld.apk
KEYSTORE      := $(BUILD_DIR)/debug.keystore

.PHONY: all build extract clean

all: extract

# ── Build signed APK ────────────────────────────────────────────────────────

build: $(SIGNED_APK)

$(KEYSTORE):
	@mkdir -p $(BUILD_DIR)
	keytool -genkeypair -v \
	  -keystore $@ \
	  -alias androiddebugkey \
	  -keyalg RSA -keysize 2048 \
	  -validity 10000 \
	  -dname "CN=Android Debug,O=Android,C=US" \
	  -storepass android \
	  -keypass android

$(COMPILED_DIR): $(RES_DIR)
	@mkdir -p $(COMPILED_DIR)
	$(AAPT2) compile --dir $(RES_DIR) -o $(COMPILED_DIR)

$(LINKED_APK): $(COMPILED_DIR) $(SRC)/AndroidManifest.xml $(KEYSTORE)
	$(AAPT2) link \
	  --proto-format \
	  -o /dev/null 2>/dev/null || true  # test proto-format support
	$(AAPT2) link \
	  -o $(LINKED_APK) \
	  -I $(ANDROID_JAR) \
	  --manifest $(SRC)/AndroidManifest.xml \
	  --min-sdk-version 28 \
	  --target-sdk-version 33 \
	  --version-code 1 \
	  --version-name "0.1.0" \
	  $(COMPILED_DIR)/*.flat \
	  --auto-add-overlay

$(ALIGNED_APK): $(LINKED_APK)
	$(ZIPALIGN) -f -p 4 $(LINKED_APK) $(ALIGNED_APK)

$(SIGNED_APK): $(ALIGNED_APK) $(KEYSTORE)
	$(APKSIGNER) sign \
	  --ks $(KEYSTORE) \
	  --ks-pass pass:android \
	  --ks-key-alias androiddebugkey \
	  --key-pass pass:android \
	  --out $(SIGNED_APK) \
	  $(ALIGNED_APK)
	@echo "Built: $(SIGNED_APK)"

# ── Extract golden binaries ──────────────────────────────────────────────────

extract: $(SIGNED_APK)
	@mkdir -p $(BINARY_DIR)
	unzip -p $(SIGNED_APK) AndroidManifest.xml > $(BINARY_DIR)/AndroidManifest.xml
	unzip -p $(SIGNED_APK) resources.arsc      > $(BINARY_DIR)/resources.arsc
	@echo "Golden files written to $(BINARY_DIR)/"
	@ls -lh $(BINARY_DIR)/

# ── Inspect helpers ──────────────────────────────────────────────────────────

dump-badging: $(SIGNED_APK)
	$(AAPT2) dump badging $(SIGNED_APK)

dump-resources: $(SIGNED_APK)
	$(AAPT2) dump resources $(SIGNED_APK)

verify: $(SIGNED_APK)
	$(APKSIGNER) verify --verbose $(SIGNED_APK)

# ── Clean ────────────────────────────────────────────────────────────────────

clean:
	rm -rf $(BUILD_DIR)

clean-golden:
	rm -rf $(BINARY_DIR)
