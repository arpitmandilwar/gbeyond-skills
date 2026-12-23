// Saves a blob (for example a PDF) as a file, using a temporary link.
export function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const certificateFileName = (certificateId) => `GBeyond-Skills-Certificate-${certificateId}.pdf`;