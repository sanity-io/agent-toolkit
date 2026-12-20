# Migrating a userland singleton setup

Typical userland implementations combine three pieces; each is subsumed by the registry:

| Userland technique                                               | First-class replacement                                         |
| ---------------------------------------------------------------- | --------------------------------------------------------------- |
| `document.newDocumentOptions` filtering out the type             | Automatic (tagged singleton templates are never create options) |
| `document.actions` filtering `duplicate`                         | Automatic (terminal, non-bypassable)                            |
| Custom structure with `S.document().schemaType(x).documentId(y)` | Keep, or simplify to `S.listItem().singleton(id)`               |

Migration steps:

1. Add the singleton to `document.singletons` (string shorthand when id, document id, and type name are all identical).
2. Delete the manual `newDocumentOptions` and `duplicate` filtering for that type.
3. Replace the manual structure wiring with `S.listItem().singleton(id)` (or keep the manual wiring — it remains fully supported; ensure the `documentId`/`schemaType` pair matches the definition so `context.singleton` resolves). If the only reason a custom structure existed was to surface the singletons, delete the resolver entirely and let the default structure do it.
4. If the schema type is _only_ used by the singleton, nothing else changes. If it's shared with ordinary documents, set `allowNonSingletonDocuments: true` on the singleton definition to keep them creatable and listed (`sanity` 6.24.0 or later — see [Shared schema types](../SKILL.md#shared-schema-types-allownonsingletondocuments)). On 6.23.0 and earlier, add an explicit untagged template and `S.documentTypeListItem(typeName)` instead.
