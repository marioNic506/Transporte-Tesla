import type { Id } from "../../convex/_generated/dataModel";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxSize = 5 * 1024 * 1024;

export async function uploadImage(
  file: File,
  getUploadUrl: () => Promise<string>,
): Promise<Id<"_storage">> {
  if (!allowedTypes.has(file.type)) {
    throw new Error("Selecciona una imagen JPG, PNG o WebP.");
  }
  if (file.size > maxSize) {
    throw new Error("La imagen no puede superar 5 MB.");
  }

  const uploadUrl = await getUploadUrl();
  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!response.ok) {
    throw new Error("No se pudo subir la imagen. Inténtalo nuevamente.");
  }

  const payload: unknown = await response.json();
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("storageId" in payload) ||
    typeof payload.storageId !== "string"
  ) {
    throw new Error("El servicio de almacenamiento devolvió una respuesta inválida.");
  }

  return payload.storageId as Id<"_storage">;
}
