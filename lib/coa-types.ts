export interface CoaSummary {
  id: string;
  productSlug: string;
  productName: string;
  lotNumber: string;
  coaNumber: string;
  purity: string;
  analysisDate: string;
  downloadUrl: string;
  lab?: string;
  isCurrent: boolean;
  createdAt: string;
}

export function hasDownloadableCoa(
  coa: CoaSummary | null | undefined,
): coa is CoaSummary {
  return Boolean(coa?.downloadUrl && coa.downloadUrl !== "#");
}

