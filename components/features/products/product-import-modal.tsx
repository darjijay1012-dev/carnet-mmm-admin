"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ImagePlus,
  Loader2,
  RefreshCw,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { ApiError } from "@/lib/api/client";
import {
  ImportRowResult,
  ProductImportResult,
  checkProductsCsv,
  importProductsCsv,
} from "@/lib/api/products";
import { imageFileProblem, uploadImage } from "@/lib/api/uploads";
import {
  COLUMN_GUIDE,
  buildFailedRowsCsv,
  buildProductTemplate,
  downloadText,
} from "@/lib/utils/product-csv";

type Step = "pick" | "checking" | "checked" | "importing" | "done";

interface CategoryLike {
  name: string;
  subcategories?: { name: string }[];
}

const MAX_CSV_BYTES = 5 * 1024 * 1024;
const UPLOAD_CONCURRENCY = 3;

const fileKey = (name: string) => name.split(/[\\/]/).pop()!.trim().toLowerCase();

/** Why a chosen file can't be the CSV, or null. */
function csvFileProblem(file: File): string | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx") || name.endsWith(".xls") || name.endsWith(".numbers") || name.endsWith(".ods")) {
    return 'That\'s a spreadsheet file, not a CSV. In Excel choose File → Save As → "CSV UTF-8 (Comma delimited)"; in Google Sheets File → Download → CSV.';
  }
  if (file.size > MAX_CSV_BYTES) return "The CSV is larger than 5 MB. Split it into smaller files.";
  if (file.size === 0) return "That file is empty.";
  return null;
}

const ACTION_STYLE: Record<ImportRowResult["action"], { label: string; cls: string }> = {
  create: { label: "New", cls: "bg-success-surface text-success" },
  update: { label: "Update", cls: "bg-primary-surface text-primary" },
  error: { label: "Error", cls: "bg-error-surface text-error" },
};

export function ProductImportModal({
  open,
  onClose,
  onImported,
  categories,
  onExport,
}: {
  open: boolean;
  onClose: () => void;
  /** Called after an import that saved at least one product. */
  onImported: () => void;
  categories: CategoryLike[];
  /** Downloads the current products as CSV (to edit and import back). */
  onExport: () => Promise<void>;
}) {
  const [step, setStep] = useState<Step>("pick");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvProblem, setCsvProblem] = useState<string | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [result, setResult] = useState<ProductImportResult | null>(null);
  const [checkUnavailable, setCheckUnavailable] = useState(false);
  const [progress, setProgress] = useState("");
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [exporting, setExporting] = useState(false);
  const csvInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  const busy = step === "checking" || step === "importing";

  const reset = () => {
    setStep("pick");
    setCsvFile(null);
    setCsvProblem(null);
    setImages([]);
    setResult(null);
    setCheckUnavailable(false);
    setProgress("");
    setOnlyProblems(false);
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const chooseCsv = (file: File | undefined) => {
    if (!file) return;
    setCsvFile(file);
    setCsvProblem(csvFileProblem(file));
    setResult(null);
    setStep("pick");
  };

  const addImages = (files: FileList | null) => {
    if (!files?.length) return;
    const next = [...images];
    const problems: string[] = [];
    for (const f of Array.from(files)) {
      const problem = imageFileProblem(f);
      if (problem) {
        problems.push(`${f.name}: ${problem}`);
        continue;
      }
      const at = next.findIndex((x) => fileKey(x.name) === fileKey(f.name));
      if (at >= 0) next[at] = f;
      else next.push(f);
    }
    setImages(next);
    if (problems.length) toast.error(problems.slice(0, 3).join("\n"), { duration: 7000 });
    setResult(null);
    if (step !== "pick") setStep("pick");
  };

  const imageNames = useMemo(() => images.map((f) => f.name), [images]);

  const check = async () => {
    if (!csvFile || csvProblem) return;
    setStep("checking");
    try {
      const res = await checkProductsCsv(csvFile, { imageFiles: imageNames });
      setResult(res);
      setOnlyProblems(res.failed > 0 && res.failed < res.total);
      setStep("checked");
    } catch (err) {
      const e = err as ApiError;
      if (e.status === 404) {
        // The server predates the check step: offer a direct import.
        setCheckUnavailable(true);
        setStep("pick");
        return;
      }
      setStep("pick");
      toast.error(e.message || "Couldn't read the file");
    }
  };

  /** Uploads the attached pictures the CSV uses; name → URL. */
  const uploadUsedImages = async (used: string[]) => {
    const wanted = images.filter((f) => used.includes(fileKey(f.name)));
    const map: Record<string, string> = {};
    let done = 0;
    let next = 0;
    const failures: string[] = [];
    setProgress(`Uploading pictures 0 of ${wanted.length}…`);
    const worker = async () => {
      while (next < wanted.length) {
        const f = wanted[next];
        next += 1;
        try {
          // eslint-disable-next-line no-await-in-loop
          const up = await uploadImage(f, "product-image");
          map[f.name] = up.url;
        } catch (err) {
          failures.push(`${f.name}: ${(err as Error).message}`);
        }
        done += 1;
        setProgress(`Uploading pictures ${done} of ${wanted.length}…`);
      }
    };
    await Promise.all(Array.from({ length: Math.min(UPLOAD_CONCURRENCY, wanted.length) }, worker));
    if (failures.length) toast.error(`Some pictures didn't upload:\n${failures.slice(0, 3).join("\n")}`, { duration: 8000 });
    return map;
  };

  const runImport = async () => {
    if (!csvFile) return;
    setStep("importing");
    try {
      const used = result?.images.files ?? images.map((f) => fileKey(f.name));
      const imageMap = used.length ? await uploadUsedImages(used) : {};
      setProgress(
        (result?.images.links ?? 0) > 0
          ? `Saving products and downloading ${result?.images.links} image link${result?.images.links === 1 ? "" : "s"}… this can take a few minutes.`
          : "Saving products…",
      );
      const res = await importProductsCsv(csvFile, { imageFiles: imageNames, imageMap });
      setResult(res);
      setOnlyProblems(res.failed > 0);
      setStep("done");
      const saved = res.created + res.updated;
      if (saved > 0) {
        onImported();
        toast.success(
          [res.created && `${res.created} added`, res.updated && `${res.updated} updated`].filter(Boolean).join(", ") +
            (res.failed ? ` · ${res.failed} row${res.failed === 1 ? "" : "s"} need fixing` : ""),
        );
      } else {
        toast.error(res.failed ? "Nothing was imported: every row has a problem" : "The file had no product rows");
      }
    } catch (err) {
      setStep(result ? "checked" : "pick");
      toast.error((err as Error).message || "Import failed");
    } finally {
      setProgress("");
    }
  };

  const downloadTemplate = () => {
    downloadText(buildProductTemplate(categories), "carnet-products-template.csv");
  };

  const downloadFailed = () => {
    if (!result) return;
    downloadText(buildFailedRowsCsv(result.headers, result.rows), "products-to-fix.csv");
  };

  const exportCurrent = async () => {
    setExporting(true);
    try {
      await onExport();
    } finally {
      setExporting(false);
    }
  };

  const toSave = result ? result.created + result.updated : 0;
  const unusedImages = result
    ? images.filter((f) => !result.images.files.includes(fileKey(f.name))).map((f) => f.name)
    : [];
  const shownRows = result ? (onlyProblems ? result.rows.filter((r) => r.action === "error" || r.note) : result.rows) : [];

  const footer = (
    <>
      {(step === "checked" || step === "done") && result?.rows.some((r) => r.values) ? (
        <button
          type="button"
          onClick={downloadFailed}
          className="mr-auto border border-divider text-text-secondary text-sm rounded-button h-11 px-4 hover:bg-surface-variant flex items-center gap-2"
          title="Only the rows with problems, with an error column: fix them and import this file"
        >
          <Download className="w-4 h-4" />
          Rows to fix (.csv)
        </button>
      ) : null}
      {step === "done" ? (
        <button
          type="button"
          onClick={close}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5"
        >
          Done
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={step === "checked" ? () => setStep("pick") : close}
            disabled={busy}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant disabled:opacity-50"
          >
            {step === "checked" ? "Back" : "Cancel"}
          </button>
          {step === "checked" || (checkUnavailable && step === "pick") ? (
            <button
              type="button"
              onClick={runImport}
              disabled={busy || !csvFile || Boolean(csvProblem) || (step === "checked" && toSave === 0)}
              className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 disabled:opacity-50 flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              {checkUnavailable && !result
                ? "Import without checking"
                : `Import ${toSave} product${toSave === 1 ? "" : "s"}${result?.failed ? ` (skip ${result.failed})` : ""}`}
            </button>
          ) : (
            <button
              type="button"
              onClick={check}
              disabled={busy || !csvFile || Boolean(csvProblem)}
              className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 disabled:opacity-50 flex items-center gap-2"
            >
              {step === "checking" ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {step === "checking" ? "Checking…" : "Check file"}
            </button>
          )}
          {step === "importing" && (
            <span className="flex items-center gap-2 text-sm text-text-secondary">
              <Loader2 className="w-4 h-4 animate-spin" /> Importing…
            </span>
          )}
        </>
      )}
    </>
  );

  return (
    <ModalWrapper open={open} onClose={close} title="Import products from CSV" width="max-w-4xl" footer={footer}>
      {step === "importing" ? (
        <div className="py-14 flex flex-col items-center gap-3 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
          <p className="text-text-primary font-medium">{progress || "Importing…"}</p>
          <p className="text-text-tertiary text-sm">Keep this window open until it finishes.</p>
        </div>
      ) : step === "checked" || step === "done" ? (
        result && (
          <ResultView
            result={result}
            done={step === "done"}
            unusedImages={unusedImages}
            onlyProblems={onlyProblems}
            setOnlyProblems={setOnlyProblems}
            rows={shownRows}
          />
        )
      ) : (
        <div className="space-y-5">
          {/* 1. template */}
          <section>
            <h3 className="text-sm font-semibold text-text-primary mb-2">1. Start from the template</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadTemplate}
                className="border border-divider text-text-primary text-sm rounded-button h-10 px-4 hover:bg-surface-variant flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> Download template
              </button>
              <button
                type="button"
                onClick={exportCurrent}
                disabled={exporting}
                className="border border-divider text-text-primary text-sm rounded-button h-10 px-4 hover:bg-surface-variant flex items-center gap-2 disabled:opacity-50"
                title="Your current products in the same format: change prices, stock or details and import it back"
              >
                {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                Download my products (to update them)
              </button>
            </div>
            <p className="text-xs text-text-tertiary mt-2">
              New products need name, brand, category, MRP and sale price. A row whose <b>id</b>{" "}or{" "}<b>SKU</b>{" "}
              matches an existing product updates it, and only the cells you fill in change. Delete the two example rows
              before importing.
            </p>
          </section>

          {/* 2. csv */}
          <section>
            <h3 className="text-sm font-semibold text-text-primary mb-2">2. Choose your CSV file</h3>
            <input
              ref={csvInput}
              type="file"
              accept=".csv,text/csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                chooseCsv(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => csvInput.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                chooseCsv(e.dataTransfer.files?.[0]);
              }}
              className={`w-full border-2 border-dashed rounded-card px-4 py-5 flex items-center gap-3 text-left transition-colors hover:bg-surface-variant ${
                csvProblem ? "border-error" : csvFile ? "border-success" : "border-divider"
              }`}
            >
              <FileSpreadsheet className={`w-7 h-7 ${csvFile && !csvProblem ? "text-success" : "text-text-tertiary"}`} />
              <span className="flex-1">
                <span className="block text-sm font-medium text-text-primary">
                  {csvFile ? csvFile.name : "Drop a CSV file here or click to choose"}
                </span>
                <span className="block text-xs text-text-tertiary">
                  {csvFile ? `${(csvFile.size / 1024).toFixed(1)} KB · click to choose another` : "Saved from Excel or Google Sheets as CSV, up to 2,000 rows"}
                </span>
              </span>
            </button>
            {csvProblem && <p className="text-xs text-error mt-1.5">{csvProblem}</p>}
            {checkUnavailable && (
              <p className="text-xs text-warning mt-1.5 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                The server hasn&apos;t been updated yet, so it can&apos;t check the file first. You can still import it
                directly; rows with problems are listed afterwards.
              </p>
            )}
          </section>

          {/* 3. images */}
          <section>
            <h3 className="text-sm font-semibold text-text-primary mb-1">3. Product pictures (optional)</h3>
            <p className="text-xs text-text-tertiary mb-2">
              In the <b>images</b>{" "}column put image links (https://…; Google Drive links shared as &ldquo;Anyone
              with the link&rdquo; work){" "}<i>or</i>{" "}the file names of pictures you attach here, like{" "}
              <code>notebook-front.jpg</code>. Separate several images with <code>|</code>. JPG, PNG or WEBP, up to 5 MB
              each.
            </p>
            <input
              ref={imageInput}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                addImages(e.target.files);
                e.target.value = "";
              }}
            />
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                addImages(e.dataTransfer.files);
              }}
              className="border border-divider rounded-card p-3"
            >
              <div className="flex flex-wrap gap-2">
                {images.map((f) => (
                  <span
                    key={f.name}
                    className="inline-flex items-center gap-1.5 bg-surface-variant rounded-pill pl-3 pr-1.5 h-8 text-xs text-text-primary"
                  >
                    {f.name}
                    <button
                      type="button"
                      onClick={() => setImages(images.filter((x) => x !== f))}
                      aria-label={`Remove ${f.name}`}
                      className="w-5 h-5 rounded-full hover:bg-divider flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => imageInput.current?.click()}
                  className="inline-flex items-center gap-1.5 border border-dashed border-divider rounded-pill px-3 h-8 text-xs text-text-secondary hover:bg-surface-variant"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  {images.length ? "Add more pictures" : "Attach pictures"}
                </button>
              </div>
            </div>
          </section>

          {/* guide */}
          <details className="rounded-card border border-divider">
            <summary className="cursor-pointer select-none px-4 py-2.5 text-sm font-medium text-text-primary">
              What goes in each column
            </summary>
            <div className="px-4 pb-4 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-text-secondary">
                    <th className="py-2 pr-3 font-medium">Column</th>
                    <th className="py-2 pr-3 font-medium">Needed?</th>
                    <th className="py-2 pr-3 font-medium">What to put</th>
                    <th className="py-2 font-medium">Example</th>
                  </tr>
                </thead>
                <tbody>
                  {COLUMN_GUIDE.map((c) => (
                    <tr key={c.column} className="border-t border-divider align-top">
                      <td className="py-1.5 pr-3 font-mono text-text-primary">{c.column}</td>
                      <td className="py-1.5 pr-3 text-text-secondary">{c.required ? "New products" : "—"}</td>
                      <td className="py-1.5 pr-3 text-text-secondary">{c.what}</td>
                      <td className="py-1.5 font-mono text-text-tertiary break-all">{c.example}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {categories.length > 0 && (
                <p className="text-xs text-text-secondary mt-3">
                  <b>Your categories:</b>{" "}
                  {categories
                    .map((c) =>
                      c.subcategories?.length ? `${c.name} (${c.subcategories.map((s) => s.name).join(", ")})` : c.name,
                    )
                    .join(" · ")}
                </p>
              )}
            </div>
          </details>
        </div>
      )}
    </ModalWrapper>
  );
}

function ResultView({
  result,
  done,
  unusedImages,
  onlyProblems,
  setOnlyProblems,
  rows,
}: {
  result: ProductImportResult;
  done: boolean;
  unusedImages: string[];
  onlyProblems: boolean;
  setOnlyProblems: (v: boolean) => void;
  rows: ImportRowResult[];
}) {
  const cards = [
    { label: done ? "Added" : "New products", value: result.created, cls: "text-success" },
    { label: done ? "Updated" : "Will update", value: result.updated, cls: "text-primary" },
    { label: done ? "Not saved" : "Have problems", value: result.failed, cls: result.failed ? "text-error" : "text-text-tertiary" },
  ];
  return (
    <div className="space-y-4">
      <p className="text-sm text-text-secondary">
        {done
          ? result.failed
            ? result.rows.some((r) => r.values)
            ? "Import finished. The rows below weren't saved; download them (Rows to fix), correct them and import that file."
            : "Import finished. The rows below weren't saved; correct them in your file and import those rows again."
            : "Import finished. Every row was saved."
          : result.failed
            ? "Nothing has been saved yet. Rows with problems will be skipped; fix them now or import the rest."
            : "Nothing has been saved yet. Everything looks right."}
      </p>
      <div className="grid grid-cols-3 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-card border border-divider p-3">
            <p className="text-xs text-text-secondary">{c.label}</p>
            <p className={`text-2xl font-semibold ${c.cls}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {(result.images.links > 0 || result.images.files.length > 0) && (
        <p className="text-xs text-text-secondary flex items-start gap-1.5">
          <ImagePlus className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          {done
            ? `${result.images.downloaded} image link${result.images.downloaded === 1 ? "" : "s"} downloaded${result.images.reused ? `, ${result.images.reused} reused from an earlier import` : ""}${result.images.files.length ? `, ${result.images.files.length} attached picture${result.images.files.length === 1 ? "" : "s"} used` : ""}.`
            : `${result.images.links} image link${result.images.links === 1 ? "" : "s"} will be downloaded and stored with your products${result.images.files.length ? `; ${result.images.files.length} attached picture${result.images.files.length === 1 ? "" : "s"} will be uploaded` : ""}.`}
        </p>
      )}
      {!done && unusedImages.length > 0 && (
        <p className="text-xs text-warning flex items-start gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          Not used in the CSV, so they won&apos;t be uploaded: {unusedImages.join(", ")}
        </p>
      )}
      {result.warnings.map((w) => (
        <p key={w} className="text-xs text-warning flex items-start gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          {w}
        </p>
      ))}

      {result.rows.length > 0 && (
        <div className="rounded-card border border-divider overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 bg-surface-variant">
            <span className="text-xs font-medium text-text-secondary">
              {rows.length} of {result.rows.length} rows
            </span>
            {result.rows.some((r) => r.action === "error" || r.note) && (
              <label className="text-xs text-text-secondary flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} />
                Only rows that need attention
              </label>
            )}
          </div>
          <div className="max-h-[340px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-surface">
                <tr className="text-left text-xs text-text-secondary">
                  <th className="px-3 py-2 font-medium w-14">Row</th>
                  <th className="px-3 py-2 font-medium w-24">Result</th>
                  <th className="px-3 py-2 font-medium">Product</th>
                  <th className="px-3 py-2 font-medium">Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.row} className="border-t border-divider align-top">
                    <td className="px-3 py-2 text-text-tertiary">{r.row}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-xs font-medium ${ACTION_STYLE[r.action].cls}`}>
                        {r.action === "error" ? <XCircle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        {ACTION_STYLE[r.action].label}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-text-primary">{r.name || "—"}</span>
                      {r.sku && <span className="block text-xs text-text-tertiary font-mono">{r.sku}</span>}
                    </td>
                    <td className={`px-3 py-2 text-xs ${r.action === "error" ? "text-error" : "text-text-secondary"}`}>
                      {r.message ?? r.note ?? ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
