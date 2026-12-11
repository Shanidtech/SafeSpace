# SafeSpace 2026 — GitHub Documentation Cleanup Plan

## Scope and safety

This is a read-only documentation-organization plan for the existing repository. The audit inspected the actual contents of every root-level and `docs/` Markdown/text file, including file size, line count, SHA-256 identity, headings, and representative content. No application, database, migration, package, deliverable, or Git state was changed by this plan.

The four files in `deliverables/` remain required SafeSpace materials and must not be edited:

- `deliverables/SAFESPACE_HACKATHON_PRESENTATION.pptx`
- `deliverables/SAFESPACE_MASTER_BLUEPRINT.pdf`
- `deliverables/SAFESPACE_PRESENTATION_SPEAKER_NOTES.pdf`
- `deliverables/SAFESPACE_PROJECT_SUMMARY.pdf`

## Findings summary

- 43 root `*.md`/`*.txt` files and 10 `docs/` Markdown files were inspected.
- No exact duplicate Markdown/text files were found by SHA-256 comparison.
- The root contains a mixture of public-facing documentation, technical reference material, and internal audit/progress history.
- `docs/` already contains the strongest long-form technical documentation and is the appropriate home for detailed architecture, API, database, feature, security, testing, blueprint, and presentation-note material.
- `telegram-contacts-page.txt` is a source-code snapshot, not documentation. It contains copied page code and should be excluded after owner approval.
- `user-app-search.txt` is a local search/output dump, not documentation. It contains local path/source-search material and should be excluded after owner approval.
- No exact duplicate content was identified. Several documents overlap by subject and should be consolidated only after preserving the most current, source-aligned content.

## File-by-file plan

| Exact file path | Current purpose | Duplicate or overlap | Essential? | Recommended action | Reason and evidence |
|---|---|---|---|---|---|
| `README.md` | Public project overview, setup, architecture, limitations, security, and scripts | Overlaps with setup/architecture summaries, but is the public entry point | Yes | KEEP | Professional root entry point; unique onboarding role |
| `CONTRIBUTING.md` | Contribution guidance | No material duplicate | Yes | KEEP | Standard repository governance file |
| `SECURITY.md` | Vulnerability reporting and security scope | Complements, but does not duplicate, detailed security documentation | Yes | KEEP | Standard GitHub security policy entry point |
| `CHANGELOG.md` | Version/change history | Some overlap with change reports and development logs | Yes | KEEP | Public-facing historical change record; may later absorb approved release-relevant entries |
| `API_DOCUMENTATION.md` | Short route inventory and implementation boundaries | Substantial subject overlap with `docs/SAFESPACE_API_DOCUMENTATION.md` | Yes | MOVE | Detailed `docs/` API reference is more complete; retain any unique boundary notes during merge |
| `ARCHITECTURE.md` | Earlier architecture overview and diagrams | Substantial overlap with `docs/SAFESPACE_TECHNICAL_ARCHITECTURE.md` and blueprint | Yes | MOVE | Keep detailed technical reference under `docs/`; compare source-alignment notes before merging |
| `DATABASE_SCHEMA.md` | Short Prisma/schema boundary document | Overlaps with `docs/SAFESPACE_DATABASE_DOCUMENTATION.md` | Yes | MOVE | Detailed database document should be canonical under `docs/` |
| `DEPLOYMENT_GUIDE.md` | Deployment prerequisites and operational checks | Overlaps with `SETUP_GUIDE.md` and README deployment notes | Yes | MOVE | Keep operational deployment guidance in `docs/`; avoid duplicate instructions |
| `ENVIRONMENT_VARIABLES.md` | Environment variable reference | Overlaps with README and setup instructions | Yes | MOVE | Detailed reference belongs in `docs/`; retain current MySQL/placeholders wording |
| `FEATURE_CHECKLIST.md` | Historical implementation checklist | Overlaps with `FEATURE_INVENTORY.md`, project status, and feature documentation | No as root file | MOVE | Preserve as traceability/history under `docs/` or merge into a maintained feature-status document |
| `FEATURE_INVENTORY.md` | Source-based feature status matrix | Overlaps with `docs/SAFESPACE_FEATURE_DOCUMENTATION.md` and testing/status reports | Yes | MOVE | Useful evidence-based status table, but not root-level onboarding material |
| `JOURNEY_GUARDIAN.md` | Journey Guardian implementation boundary and limitations | Overlaps with feature/API/database docs | Yes | MOVE | Useful feature-specific technical note; place under `docs/` |
| `MASTER_REQUIREMENTS.md` | Requirements trace and implementation guardrails | Overlaps with blueprint, decisions, and status records | Yes | MOVE | Preserve as project decision/requirements trace under `docs/` |
| `SETUP_GUIDE.md` | Detailed local setup | Overlaps with README and deployment guide | Yes | MOVE | Keep one detailed setup reference under `docs/`; link it from README |
| `TESTING_STATUS.md` | Recorded checks and blocked runtime tests | Overlaps with `docs/SAFESPACE_TESTING_AND_STATUS.md` and status reports | Yes | MOVE / MERGE | Preserve source-aligned limitations; consolidate with the canonical testing/status document after review |
| `DECISIONS.md` | Dated technical decisions and guardrails | Unique subject, related to requirements/status | Yes | MOVE | Important project decisions belong under `docs/` |
| `GITHUB_UPLOAD_MANIFEST.md` | Include/exclude and pre-upload checklist | Overlaps with final upload reviews | Useful historical checklist | MOVE / MERGE | Retain the current checklist if still accurate; consolidate with the final upload review rather than keeping several root reports |
| `CODEX_AUDIT_REPORT.md` | Internal AI-assisted audit and change context | Overlaps with pre-GitHub and final audit reports | No as root file | MOVE / ARCHIVE | Internal historical report; not public onboarding documentation |
| `PRE_GITHUB_AUDIT_REPORT.md` | Pre-GitHub audit status and limitations | Overlaps with final upload/repository cleanup reports | Useful audit history | MOVE / ARCHIVE | Preserve if audit history is desired, but remove from root after an approved archive policy |
| `FINAL_GITHUB_UPLOAD_REVIEW.md` | Upload-candidate security/readiness review | Overlaps with later final cleanup/upload reports | Useful audit history | MOVE / ARCHIVE | Keep as audit evidence only if needed; not a root public guide |
| `FINAL_GITHUB_REPOSITORY_CLEANUP_REPORT.md` | Repository cleanup and upload audit | Overlaps with other final cleanup reports | Useful audit history | MOVE / ARCHIVE | Latest repository-level report may be retained as the canonical historical audit; archive older duplicates by scope |
| `FINAL_CODEBASE_CLEANUP_REPORT.md` | Codebase cleanup/readiness report | Overlaps with final repository cleanup report | Useful audit history | MOVE / ARCHIVE | Distinct code-review scope but unsuitable as root-facing documentation |
| `FINAL_REMAINING_ISSUES.md` | Remaining issues for legacy files, E2E signature, and admin install | Overlaps with known issues/testing/status | Useful until resolved | MOVE / ARCHIVE | Preserve unresolved findings; archive after issues are closed and reflected in canonical docs |
| `CHANGE_REPORT.md` | One-time repository-readiness change report | Overlaps with changelog and audit reports | No as root file | MOVE / ARCHIVE | Historical implementation record, not maintained user documentation |
| `DEVELOPMENT_LOG.md` | Session-by-session development history | Overlaps with implementation progress/project status/next steps | No as root file | MOVE / ARCHIVE | Valuable provenance, but excessive root clutter; retain only if project history is intentionally published |
| `IMPLEMENTATION_PROGRESS.md` | Dated implementation progress and privacy boundaries | Overlaps with project status and feature/testing documents | Useful historical status | MOVE / MERGE | Merge current, source-verified facts into one status document; archive the log |
| `PROJECT_STATUS.md` | Dated project state, delivered implementations, and limitations | Overlaps heavily with implementation progress/testing status/next steps | Useful status source | MOVE / MERGE | Candidate canonical status document under `docs/`; reconcile contradictory historical claims before merging |
| `NEXT_STEPS.md` | Future work and manual verification tasks | Overlaps with known issues and status reports | Useful while active | MOVE / MERGE | Merge active items into a maintained roadmap/issues document under `docs/` |
| `KNOWN_ISSUES.md` | Known operational and integration risks | Overlaps with testing/status and next steps | Yes while issues remain | MOVE / MERGE | Keep issue facts, but use one canonical issue/status document under `docs/` |
| `docs/README.md` | Documentation index/package entry point | No exact duplicate | Yes | KEEP | Appropriate index for the detailed documentation set |
| `docs/SAFESPACE_API_DOCUMENTATION.md` | Detailed API route reference and limitations | Overlaps with root API snapshot | Yes | KEEP | More complete and better suited as canonical API documentation |
| `docs/SAFESPACE_DATABASE_DOCUMENTATION.md` | Prisma/MySQL model inventory, ER diagram, privacy observations | Overlaps with root database boundary | Yes | KEEP | Canonical detailed database documentation; preserve migrations separately |
| `docs/SAFESPACE_FEATURE_DOCUMENTATION.md` | Feature behavior and implementation status | Overlaps with root feature checklist/inventory and blueprint | Yes | KEEP | Best detailed feature reference; reconcile status claims with source before publication |
| `docs/SAFESPACE_MASTER_BLUEPRINT.md` | Master product/architecture/feature blueprint | Overlaps thematically with architecture/features, but is unique long-form blueprint | Yes | KEEP | Important master blueprint; retain under `docs/` |
| `docs/SAFESPACE_PRESENTATION_SPEAKER_NOTES.md` | Text speaker notes for hackathon presentation | Related to, but not duplicate of, PDF deliverable | Yes | KEEP | Useful accessible source/documentation companion to the immutable PDF |
| `docs/SAFESPACE_PROJECT_AUDIT.md` | Source-aligned project audit and limitations | Overlaps final audit/status reports | Useful audit history | KEEP / ARCHIVE | Keep if audit transparency is desired; otherwise archive with other audit records, not delete automatically |
| `docs/SAFESPACE_SECURITY_DOCUMENTATION.md` | Detailed security/privacy controls and limitations | Complements root `SECURITY.md`; not a duplicate | Yes | KEEP | Detailed technical security reference belongs in `docs/` |
| `docs/SAFESPACE_TECHNICAL_ARCHITECTURE.md` | Current runtime topology, request path, boundaries | Overlaps root architecture and blueprint | Yes | KEEP | Current detailed architecture reference; validate any stale static-upload wording before publication |
| `docs/SAFESPACE_TESTING_AND_STATUS.md` | Recorded validation results and status matrix | Overlaps root testing/status and audit reports | Yes | KEEP / MERGE | Strong candidate for canonical testing/status document; reconcile recorded historical results with fresh checks |
| `telegram-contacts-page.txt` | Copied React page/source snapshot | No documentation duplicate; temporary source artifact | No | DELETE after approval | Not useful for repository users; `.gitignore` already identifies it as temporary |
| `user-app-search.txt` | Local search-result/source excerpt dump | No documentation duplicate; temporary local artifact | No | DELETE after approval | Contains local search output and paths, not maintainable documentation; `.gitignore` already identifies it as temporary |

## Recommended target organization after approval

Root should retain the public entry points and repository configuration requested by the owner: `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, `.gitignore`, `.env.example`, `package.json`, and `package-lock.json`, plus the required application directories and their configuration files.

Detailed technical material should be linked from `docs/README.md` and organized under topics such as:

- `docs/architecture/`
- `docs/api/`
- `docs/database/`
- `docs/features/`
- `docs/security/`
- `docs/setup/`
- `docs/testing/`
- `docs/decisions/`
- `docs/archive/` for retained audit/progress history

The exact folder split is a proposed future change, not an action taken in this audit. Before moving or merging, reconcile conflicting historical statements, especially feature status and recorded build results.

## Items requiring owner approval before any cleanup

1. Whether internal audit reports should remain publicly visible in an archive.
2. Whether development history is part of the intended open-source project record.
3. Which document is canonical where status claims conflict.
4. Whether the two temporary `.txt` files may be deleted; they are recommended for deletion but were not removed.
5. Whether root technical documents should be moved to `docs/` in one organized change or retained for backward compatibility with existing links.

## Final disposition

No files were moved, renamed, merged, deleted, or edited as part of this plan. The repository is ready for an owner-approved documentation-organization pass, but no cleanup action should be taken until the archive policy and canonical-document choices above are approved.
