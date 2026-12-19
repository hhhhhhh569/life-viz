import { APP_NAME, APP_VERSION } from '../constants';
import { LockIcon } from './icons';

/** 设置里的“数据与隐私”与“关于”区，只展示说明与 M4 禁用占位。 */
export function SettingsAboutData() {
  return (
    <>
      <section className="settings-section" aria-labelledby="settings-data-title">
        <div className="settings-section__heading">
          <h3 id="settings-data-title">数据与隐私</h3>
        </div>
        <div className="privacy-card">
          <span className="privacy-card__icon">
            <LockIcon size={19} />
          </span>
          <div>
            <p>数据只保存在这台设备的浏览器里，不上传。</p>
            <p>没有账号、云端同步或统计脚本；换设备或清除浏览器数据前，记得备份。</p>
          </div>
        </div>

        <div className="data-actions">
          <div className="data-actions__copy">
            <p className="data-actions__title">
              备份与迁移
              <span className="soon-badge">即将开放</span>
            </p>
            <p className="data-actions__hint">
              导出、导入与清空所有数据会在后续里程碑开放；导入前会先备份当前数据。
            </p>
          </div>
          <div className="data-actions__buttons" aria-describedby="data-actions-soon">
            <button type="button" className="button button--ghost button--small" disabled>
              导出数据
            </button>
            <button type="button" className="button button--ghost button--small" disabled>
              导入数据
            </button>
            <button type="button" className="button button--ghost button--small" disabled>
              清空所有数据
            </button>
          </div>
          <span id="data-actions-soon" className="sr-only">
            数据导出、导入和清空功能即将开放，本轮暂不可用。
          </span>
        </div>
      </section>

      <section className="settings-about" aria-label="关于">
        <div>
          <p className="settings-about__name">{APP_NAME}</p>
          <p className="settings-about__version">版本 {APP_VERSION} · M1 预览</p>
        </div>
        <p className="settings-about__note">本地优先 · 无需账号 · 慢慢记录</p>
      </section>
    </>
  );
}
