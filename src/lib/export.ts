import * as XLSX from "xlsx";

export function exportUnusedCardsAsExcel(
  codes: { code: string; is_used: boolean; credits_amount?: number }[],
  creditsAmount?: number
) {
  const rows = codes
    .filter((c) => !c.is_used)
    .filter((c) => (creditsAmount == null ? true : c.credits_amount === creditsAmount))
    .map((c) => ({ 卡号: c.code, 密码: "", 成本单价: "" }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "未使用卡密");
  const ts = new Date();
  const suffix = creditsAmount != null ? `_c${creditsAmount}` : "";
  const fn = `cards${suffix}_${ts.getFullYear()}${String(ts.getMonth() + 1).padStart(2, "0")}${String(ts.getDate()).padStart(2, "0")}_${String(ts.getHours()).padStart(2, "0")}${String(ts.getMinutes()).padStart(2, "0")}.xlsx`;
  XLSX.writeFile(wb, fn);
}
