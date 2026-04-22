# Cleanup Baseline Metrics

Captured before and after the mega cleanup on 2026-03-19.

## Before / After Comparison

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| .js/.jsx files | 85 | 0 | -85 (all converted to .tsx) |
| .ts/.tsx files | 359 | 441 | +82 (new + converted) |
| Total source files | 473 | 443 | -30 |
| Total lines of code | 61,058 | 60,637 | -421 |
| Test files | 59 | 61 | +2 |
| Tests | 881 | 929 | +48 |
| Dead code files | 4 | 0 | -4 removed |
| Context directories | 2 | 1 | Consolidated |
| Hardcoded API keys | 3 | 0 | Moved to .env |
| Skills as symlinks | 4 | 0 | All inlined |
| PascalCase/snake_case files | ~153 | 0 | All kebab-case |
| Raw Tailwind color violations | 7+ files | 0 | Replaced with semantic tokens |
| Compound components | 0 | 3 | SectionHeader, ContentCard, SectionWrapper |
| Quality linters in CI | 0 | 2 | ESLint + nixtla-standards |
| Route organization | Flat | 3 groups | (marketing), (dashboard), (admin) |
| Component organization | Flat src/components/ | 3-layer | shared/ + modules/ + ui/ |
| Spanish TODO comments | 4 | 0 | Removed |
| Semantic CSS utilities | 0 | 12 | text-success, bg-surface, callouts, dots |

## File Counts (Pre-Cleanup)

| Extension | Count |
|-----------|-------|
| .js | 23 |
| .jsx | 62 |
| .ts | 149 |
| .tsx | 210 |
| **Total source files** | **473** |

**Total lines of code:** 61,058

## File Counts (Post-Cleanup)

| Extension | Count |
|-----------|-------|
| .js | 0 |
| .jsx | 0 |
| .ts | 155 |
| .tsx | 286 |
| **Total source files** | **443** |

**Total lines of code:** 60,637

## Test Results (Pre-Cleanup)

- **Test Files:** 59 passed (59)
- **Tests:** 881 passed (881)

## Test Results (Post-Cleanup)

- **Test Files:** 61 passed (61)
- **Tests:** 929 passed (929)

## Directory Structure (Post-Cleanup)

```
src/
├── app/
│   ├── (marketing)/     # 15 marketing pages
│   ├── (dashboard)/     # User dashboard
│   ├── (admin)/         # Admin panel
│   └── api/             # API routes
├── shared/
│   ├── components/      # 3 compound components
│   ├── hooks/           # 10 shared hooks
│   ├── lib/             # 14 utility modules
│   ├── context/         # 3 context providers
│   ├── types/           # Centralized types
│   └── utils/           # Utility functions
├── modules/             # 18 feature modules
│   ├── admin/, ambassadors/, app/, blog/, blog-charts/
│   ├── brand-kit/, company/, dashboard/, docs/
│   ├── ecosystem/, home/, industries/, laurel-wreath-award/
│   ├── layout/, marketing/, react-flow-components/
│   ├── sales/, seo/, success-stories/
├── components/
│   ├── ui/              # shadcn/ui primitives
│   ├── ai-elements/     # AI UI components
│   └── [18 shared components: navbar, footer, etc.]
```

## New Quality Tooling

- **nixtla-standards linter** (`scripts/nixtla-standards.ts`): Checks kebab-case, no .js/.jsx, raw colors, file size, import depth
- **CI quality job** (`.github/workflows/test.yml`): ESLint + nixtla-standards + theme-consistency on every PR
- **Theme consistency test** (`src/__tests__/theme-consistency.test.ts`): Enforces semantic color tokens

## New Skills

- **component-creation** (`.claude/skills/component-creation/`): Guide for creating new components via AI
- **contributing** (`.claude/skills/contributing/`): Developer onboarding and conventions
- **react-doctor**, **vercel-react-best-practices**, **vercel-composition-patterns**, **web-design-guidelines**: Inlined from .agents/

## New Documentation

- **DESIGN_SYSTEM.md** (`src/DESIGN_SYSTEM.md`): Color tokens, typography, layout, compound components, anti-patterns
- **architecture.md**: Updated with new structure and mermaid diagrams
- **CLAUDE.md**: Updated file locations and component patterns
