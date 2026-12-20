import { useRef, useState, type ChangeEvent } from 'react';
import { formatNumber } from '../lib/format';
import type {
  ImportPrepareResult,
} from '../lib/backup';
import type { AppDataV1 } from '../lib/types';
import { ConfirmDialog } from './ConfirmDialog';

export interface DataActionsProps {
  /** 当前记录天数，只用于确认文案。 */
  logsCount: number;
  /** 校验文件文本并给出中文错误；失败时由 App 负责反馈。 */
  onImportText: (text: string) => ImportPrepareResult;
  onImportConfirm: (data: AppDataV1) => void;
  onExport: () => void;
  onClearAll: () => void;
}

/**
 * 设置里的“数据管理”区：导出 JSON、导入 JSON（先校验再二次确认）与
 * 清空所有数据（二次确认）。校验逻辑全部在 lib/backup.ts + lib/storage.ts。
 */
export function DataActions({
  logsCount,
  onImportText,
  onImportConfirm,
  onExport,
  onClearAll,
}: DataActionsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<AppDataV1 | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = onImportText(String(reader.result ?? ''));
      if (result.ok) {
        setPendingImport(result.data);
      }
    };
    reader.onerror = () => {
      onImportText('\u0000invalid-file-read');
    };
    reader.readAsText(file);
  };

  const handleImportConfirm = () => {
    const data = pendingImport;
    setPendingImport(null);
    if (data) onImportConfirm(data);
  };

  return (
    <div className="data-actions data-actions--active">
      <div className="data-actions__copy">
        <p className="data-actions__title">备份与迁移</p>
        <p className="data-actions__hint">
          导出一份 JSON 备份到本地；导入前会先严格校验，并把当前数据自动备份在本机。
          清空会回到首次引导，且无法撤销。
        </p>
      </div>
      <div className="data-actions__buttons">
        <button
          type="button"
          className="button button--ghost button--small"
          onClick={onExport}
        >
          导出数据
        </button>
        <button
          type="button"
          className="button button--ghost button--small"
          onClick={() => fileInputRef.current?.click()}
        >
          导入数据
        </button>
        <button
          type="button"
          className="button button--ghost button--small"
          onClick={() => setConfirmClear(true)}
        >
          清空所有数据
        </button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        onChange={handleFileChange}
      />

      {pendingImport && (
        <ConfirmDialog
          title="导入这份备份？"
          description={`这份备份合法，包含 ${formatNumber(
            Object.keys(pendingImport.logs).length,
          )} 天记录。导入后会替换当前的 ${formatNumber(
            logsCount,
          )} 天记录；导入前会先把现在的数据自动备份到本机（life-viz:backup）。`}
          confirmLabel="确认导入"
          onConfirm={handleImportConfirm}
          onCancel={() => setPendingImport(null)}
        />
      )}
      {confirmClear && (
        <ConfirmDialog
          title="清空所有数据？"
          description="周历、设置与全部记录都会被删除，回到首次引导。此操作无法撤销；建议先导出一份备份。"
          confirmLabel="确认清空"
          danger
          onConfirm={() => {
            setConfirmClear(false);
            onClearAll();
          }}
          onCancel={() => setConfirmClear(false)}
        />
      )}
    </div>
  );
}
