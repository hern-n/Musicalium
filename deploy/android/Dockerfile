FROM node:24-bookworm-slim
ARG RUST_VERSION=1.94.0
ARG CMDLINE_TOOLS=13114758
ARG NDK_VERSION=28.2.13676358
ARG ANDROID_API=36
ARG BUILD_TOOLS=36.0.0
ENV ANDROID_HOME=/opt/android-sdk ANDROID_SDK_ROOT=/opt/android-sdk \
    CARGO_HOME=/opt/cargo RUSTUP_HOME=/opt/rustup GRADLE_USER_HOME=/work/.gradle
ENV NDK_HOME=/opt/android-sdk/ndk/${NDK_VERSION}
ENV PATH=/opt/cargo/bin:/opt/android-sdk/cmdline-tools/latest/bin:/opt/android-sdk/platform-tools:/opt/android-sdk/build-tools/${BUILD_TOOLS}:${PATH}
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl unzip zip python3 openjdk-17-jdk-headless \
    build-essential pkg-config libssl-dev git && rm -rf /var/lib/apt/lists/*
RUN curl --fail --location --silent --show-error https://sh.rustup.rs | sh -s -- -y --profile minimal --default-toolchain "${RUST_VERSION}" \
    && rustup target add aarch64-linux-android armv7-linux-androideabi
RUN mkdir -p "${ANDROID_HOME}/cmdline-tools" && \
    curl --fail --location --silent --show-error "https://dl.google.com/android/repository/commandlinetools-linux-${CMDLINE_TOOLS}_latest.zip" -o /tmp/android-tools.zip && \
    unzip -q /tmp/android-tools.zip -d /tmp/android-tools && \
    mv /tmp/android-tools/cmdline-tools "${ANDROID_HOME}/cmdline-tools/latest" && rm -rf /tmp/android-tools*
RUN yes | sdkmanager --licenses >/dev/null && \
    sdkmanager "platform-tools" "platforms;android-${ANDROID_API}" "build-tools;${BUILD_TOOLS}" "ndk;${NDK_VERSION}"
WORKDIR /work
COPY package.json package-lock.json /opt/deps/
RUN cd /opt/deps && npm ci --no-audit --no-fund
ENTRYPOINT ["/bin/bash", "/project/deploy/android/container-build.sh"]
