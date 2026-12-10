import { useRef, useState } from 'react';
import { FileText, UploadCloud, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export function FileDropzone({ files = [], onChange, progress = 0, uploading = false }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const addFiles = (incomingList) => {
    setError('');
    const incoming = Array.from(incomingList || []);
    const valid = [];
    for (const file of incoming) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(`"${file.name}" is not supported. Use PDF, JPG, or PNG.`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setError(`"${file.name}" exceeds 10 MB limit.`);
        continue;
      }
      valid.push(file);
    }
    const merged = [...files, ...valid].slice(0, 10);
    onChange(merged);
  };

  const removeAt = (idx) => {
    onChange(files.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition-colors',
          dragging
            ? 'border-primary-700 bg-primary-50/60 dark:border-primary-400 dark:bg-primary-900/30'
            : 'border-line-strong bg-surface-muted/40'
        )}
      >
        <UploadCloud
          className="h-8 w-8 text-primary-700 dark:text-primary-400"
          aria-hidden="true"
        />
        <p className="mt-2 text-sm font-medium text-ink">
          Drag &amp; drop medical files here, or{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="font-semibold text-primary-700 underline dark:text-primary-400"
          >
            browse files
          </button>
        </p>
        <p className="mt-1 text-xs text-ink-muted">PDF, JPG, PNG up to 10 MB each (max 10 files)</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={(e) => addFiles(e.target.files)}
          className="sr-only"
          aria-label="Choose medical files to upload"
        />
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
          {error}
        </p>
      ) : null}

      {files.length > 0 ? (
        <ul className="space-y-2">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface-muted px-3 py-2 text-sm"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText
                  className="h-4 w-4 shrink-0 text-primary-700 dark:text-primary-400"
                  aria-hidden="true"
                />
                <span className="truncate text-ink">{file.name}</span>
                <span className="shrink-0 font-mono text-xs text-ink-muted">
                  ({Math.round(file.size / 1024)} KB)
                </span>
              </div>
              {!uploading ? (
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  aria-label={`Remove ${file.name}`}
                  className="rounded p-1 text-ink-muted hover:bg-surface-elevated hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {uploading ? (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-ink-muted">
            <span>Uploading...</span>
            <span className="font-mono">{progress}%</span>
          </div>
          <progress value={progress} max="100" className="h-2 w-full rounded" />
        </div>
      ) : null}
    </div>
  );
}

export default FileDropzone;
