# Single monorepo image for the three Node processes.
# Build from the repository root with --build-arg APP=web|realtime|worker.
# NOTE: authored in M0 but not yet built in CI/local (Docker daemon unavailable
# on the initial workstation). Validate in the first CI run that builds images.

FROM node:24-bookworm-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@11.22.0 --activate
WORKDIR /repo

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps ./apps
COPY packages ./packages
COPY scripts ./scripts
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
ARG APP=web
RUN if [ "$APP" = "web" ]; then pnpm --filter @stockholmlife/web build; else pnpm --filter "@stockholmlife/$APP" build; fi

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /repo /repo
ARG APP=web
ENV APP=$APP
EXPOSE 3000 3001 3002
CMD if [ "$APP" = "web" ]; then pnpm --filter @stockholmlife/web start; else pnpm --filter "@stockholmlife/$APP" start; fi
