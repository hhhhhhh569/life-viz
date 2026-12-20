import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useModal } from '../hooks/useModal';
import { getDashboardStats, getHeatmapSeries } from '../lib/insights';
import { parseLocalDate } from '../lib/date';
import { getCurrentWeekIndex } from '../lib/life';
import { downloadBlob } from '../lib/download';
import { drawShareCard, getCardFileName, CARD_HEIGHT, CARD_WIDTH } from '../lib/shareCard';
import type { DayLog, ISODate } from '../lib/types';
import { CloseIcon, DownloadIcon } from './icons';

interface ShareCardDialogProps {
  logs: Record<ISODate, DayLog>;
  birthDate: string;
  today: Date;
  onClose: () => void;
  /** 下载成功/失败的中文反馈，交给 App 的 toast。 */
  onNotify: (message: string) => void;
}

/**
 * 回顾分享卡预览弹窗：打开即用原生 Canvas 画 1080×1920 竖版卡片，
 * “下载 PNG”导出 life-card-YYYYMMDD.png。绘制全程本地，无网络请求。
 */
export function ShareCardDialog({
  logs,
  birthDate,
  today,
  onClose,
  onNotify,
}: ShareCardDialogProps) {
  const dialogRef = useModal<HTMLDivElement>(onClose);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [downloaded, setDownloaded] = useState(false);

  const stats = useMemo(
    () => getDashboardStats(logs, birthDate, today),
    [logs, birthDate, today],
  );
  const moodSeries = useMemo(
    () => getHeatmapSeries(logs, { metric: 'mood', today, birthDate }),
    [logs, today, birthDate],
  );
  const weeksWalked = useMemo(() => {
    const birth = parseLocalDate(birthDate);
    return birth ? getCurrentWeekIndex(birth, today) : 0;
  }, [birthDate, today]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawShareCard(canvas, { weeksWalked, loggedDays: stats.loggedDays, moodSeries, today });
  }, [weeksWalked, stats.loggedDays, moodSeries, today]);

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          onNotify('导出失败：浏览器没有返回图片数据，请重试。');
          return;
        }
        downloadBlob(blob, getCardFileName(today));
        setDownloaded(true);
        onNotify('回顾卡片已下载。');
      }, 'image/png');
    } catch {
      onNotify('导出失败：浏览器拒绝了图片下载。');
    }
  }, [onNotify, today]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="share-card-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-card-title"
        tabIndex={-1}
      >
        <header className="share-card-dialog__header">
          <div>
            <p className="section-kicker">SHARE CARD</p>
            <h2 id="share-card-title">回顾卡片</h2>
            <p>一张竖版卡片：只包含周数、记录天数与最近一年的心情颜色，不含任何隐私细节。</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭回顾卡片">
            <CloseIcon size={20} />
          </button>
        </header>

        <div className="share-card-dialog__body">
          <canvas
            ref={canvasRef}
            className="share-card-canvas"
            width={CARD_WIDTH}
            height={CARD_HEIGHT}
            role="img"
            aria-label="回顾卡片预览：已走过的周数、记录天数与最近 365 天的心情像素图"
          />
        </div>

        <footer className="share-card-dialog__footer">
          {downloaded && <p className="share-card-dialog__note">已生成 life-card-YYYYMMDD.png。</p>}
          <div className="share-card-dialog__actions">
            <button type="button" className="button button--secondary" onClick={onClose}>
              关闭
            </button>
            <button type="button" className="button button--primary" onClick={handleDownload}>
              <DownloadIcon size={16} />
              下载 PNG
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
