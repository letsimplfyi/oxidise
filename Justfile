default:
    @just --list
install:
    npm ci
dev:
    npm run dev
check:
    npm run build && npm run check
preview:
    npm run preview
