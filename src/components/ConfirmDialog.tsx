import { useModal } from '../hooks/useModal';
import { CloseIcon } from './icons';

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  /** 危险操作（清空数据）用红色确认按钮；导入用主色按钮。 */
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * 通用二次确认模态：导入备份与清空所有数据共用。
 * 焦点行为与设置对话框一致（useModal），确认/取消都必须是显式点击。
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useModal<HTMLDivElement>(onCancel);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        tabIndex={-1}
      >
        <header className="confirm-dialog__header">
          <h2 id="confirm-dialog-title">{title}</h2>
          <button
            type="button"
            className="icon-button"
            onClick={onCancel}
            aria-label="关闭确认框"
          >
            <CloseIcon size={20} />
          </button>
        </header>
        <p className="confirm-dialog__description">{description}</p>
        <footer className="confirm-dialog__actions">
          <button
            type="button"
            className="button button--secondary"
            onClick={onCancel}
          >
            取消
          </button>
          <button
            type="button"
            className={`button ${danger ? 'button--danger' : 'button--primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </footer>
      </div>
    </div>
  );
}
