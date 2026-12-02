import datetime
import re
from pathlib import Path


root = Path(__file__).resolve().parent.parent
convex = root / "convex"
output = root / "docs" / "CONTRATO-API.md"


def extract_args_object(source, start):
    next_export = re.search(r"\nexport const ", source[start + 1 :])
    end = start + 1 + next_export.start() if next_export else len(source)
    declaration = source[start:end]
    match = re.search(r"\bargs\s*:\s*\{", declaration)
    if not match:
        return "(ver implementacion)"

    opening = match.end() - 1
    depth = 0
    quote = None
    escaped = False
    line_comment = False
    block_comment = False
    index = opening
    while index < len(declaration):
        character = declaration[index]
        following = declaration[index + 1] if index + 1 < len(declaration) else ""

        if line_comment:
            if character == "\n":
                line_comment = False
        elif block_comment:
            if character == "*" and following == "/":
                block_comment = False
                index += 1
        elif quote:
            if escaped:
                escaped = False
            elif character == "\\":
                escaped = True
            elif character == quote:
                quote = None
        elif character in ("'", '"', "`"):
            quote = character
        elif character == "/" and following == "/":
            line_comment = True
            index += 1
        elif character == "/" and following == "*":
            block_comment = True
            index += 1
        elif character == "{":
            depth += 1
        elif character == "}":
            depth -= 1
            if depth == 0:
                return re.sub(r"\s+", " ", declaration[opening + 1 : index]).strip()[:500]
        index += 1

    return "(ver implementacion)"


rows = []
registered_wrappers = {
    "query",
    "mutation",
    "action",
    "internalQuery",
    "internalMutation",
    "internalAction",
    "adminQuery",
    "adminMutation",
    "adminAction",
    "staffQuery",
    "staffMutation",
    "sellerMutation",
    "fleetCatalogQuery",
    "customerQuery",
    "customerMutation",
    "sellerOrCustomerQuery",
    "sellerOrCustomerMutation",
}
for file in sorted(convex.rglob("*.ts")):
    if "_generated" in file.parts:
        continue
    text = file.read_text(encoding="utf-8")
    for match in re.finditer(
        r"export const ([A-Za-z0-9_]+)\s*=\s*([A-Za-z0-9_]+)\(", text
    ):
        name = match.group(1)
        wrapper = match.group(2)
        if wrapper not in registered_wrappers:
            continue
        kind = (
            wrapper
            if wrapper in (
                "query",
                "mutation",
                "action",
                "internalQuery",
                "internalMutation",
                "internalAction",
            )
            else wrapper
        )
        args = extract_args_object(text, match.start())
        rows.append((file.name, name, kind, wrapper, args))

lines = [
    "# Contrato API Convex",
    "",
    f"Inventario generado: {datetime.date.today().isoformat()}",
    "",
    "## Funciones exportadas",
    "",
    "| Archivo | Nombre | Tipo | Wrapper | Args resumidos |",
    "|---|---|---|---|---|",
]
for file_name, name, kind, wrapper, args in rows:
    values = (
        file_name,
        name,
        kind,
        wrapper,
        args.replace("|", "\\|"),
    )
    lines.append("| %s | %s | %s | %s | %s |" % values)

lines.extend(
    [
        "",
        "## Consumidores frontend",
        "",
        "| Archivo/pagina | Funcion consumida |",
        "|---|---|",
    ]
)
seen = set()
for file in sorted((root / "src").rglob("*")):
    if file.suffix not in (".ts", ".tsx"):
        continue
    text = file.read_text(encoding="utf-8")
    for match in re.finditer(
        r"api\.([A-Za-z0-9_]+)\.([A-Za-z0-9_]+)", text
    ):
        key = (
            str(file.relative_to(root)).replace("\\", "/"),
            f"{match.group(1)}.{match.group(2)}",
        )
        if key not in seen:
            seen.add(key)
            lines.append(f"| {key[0]} | api.{key[1]} |")

schema = (convex / "schema.ts").read_text(encoding="utf-8")
tables = re.findall(
    r"^\s{2}([A-Za-z0-9_]+):\s*defineTable\(", schema, re.M
)
relations = []
for table in tables:
    start = schema.find(f"{table}: defineTable")
    positions = [
        schema.find(f"{candidate}: defineTable", start + 1)
        for candidate in tables
    ]
    end = min((position for position in positions if position > start), default=len(schema))
    block = schema[start:end]
    relations.extend(
        (table, field, target)
        for field, target in re.findall(
            r"(\w+):\s*v\.id\([\"']([^\"']+)", block
        )
    )

lines.extend(
    [
        "",
        "## Relaciones entre tablas (v.id)",
        "",
        "```mermaid",
        "erDiagram",
    ]
)
for table in tables:
    lines.append(f"  {table} {{ }}")
for source, field, target in relations:
    lines.append(f'  {source} }}o--|| {target} : "{field}"')
lines.extend(["```", ""])

output.parent.mkdir(parents=True, exist_ok=True)
output.write_text("\n".join(lines), encoding="utf-8")
