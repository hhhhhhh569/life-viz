import { APP_NAME, APP_VERSION } from '../constants';
import { LockIcon } from './icons';
import { DataActions, type DataActionsProps } from './DataActions';

export interface SettingsAboutDataProps {
  dataActions: Omit<DataActionsProps, 'logsCount'> & { logsCount: number };
}

/** 设置里的“数据与隐私”“数据管理”与“关于”区。 */
export function SettingsAboutData({ dataActions }: SettingsAboutDataProps) {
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

        <DataActions {...dataActions} />
      </section>

      <section className="settings-about" aria-label="关于">
        <div>
          <p className="settings-about__name">{APP_NAME}</p>
          <p className="settings-about__version">版本 {APP_VERSION} · M4 预览</p>
        </div>
        <p className="settings-about__note">本地优先 · 无需账号 · 慢慢记录</p>
      </section>
    </>
  );
}
