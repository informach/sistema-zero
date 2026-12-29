FROM node:22.17.0-bookworm-slim

COPY --from=docker.io/cloudflare/sandbox:0.12.12 /container-server/sandbox /sandbox

WORKDIR /opt/sz-runtime
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/sz-runtime/browsers

COPY runtime/package.json ./package.json
COPY runtime/package-lock.json ./package-lock.json
RUN npm ci --ignore-scripts --no-audit --no-fund \
  && node node_modules/playwright-core/cli.js install --with-deps chromium --only-shell \
  && npm cache clean --force \
  && chmod -R a-w /opt/sz-runtime

COPY runtime/pack-artifact.mjs ./
COPY runtime/check-project.mjs ./
COPY runtime/validation-profile.json ./
COPY runtime/playtest.mjs runtime/gameplay.mjs runtime/check-objectives.mjs runtime/check-warm.mjs ./
COPY runtime/check-click-target.mjs runtime/check-javascript-modules.mjs runtime/check-approach.mjs runtime/check-approach-3d.mjs ./
COPY runtime/check-models-ready.mjs runtime/check-probe-globals.mjs runtime/check-keypress.mjs ./
COPY runtime/execution-observation.generated.mjs ./
COPY runtime/click-target.generated.mjs ./
COPY runtime/python-inspect.mjs ./
COPY runtime/python-source-analysis.mjs runtime/python-source-analysis.generated.mjs ./
COPY runtime/python-sdk-curation.mjs runtime/python-sdk-curation.generated.mjs ./
COPY runtime/python-playtest.mjs runtime/python-playtest.generated.mjs ./
COPY runtime/python-mission.mjs ./
COPY runtime/python-browser-resources.mjs ./
COPY runtime/portable-path.generated.mjs ./
COPY runtime/scene3d-pro.generated.mjs runtime/scene3d-pro-canonical.mjs ./
COPY runtime/world3d-map.mjs ./

RUN mkdir -p /workspace/builds \
  && chown -R node:node /workspace \
  && chmod a-w /opt/sz-runtime/*.mjs /opt/sz-runtime/*.json

USER node
WORKDIR /workspace
EXPOSE 3000
ENTRYPOINT ["/sandbox"]
