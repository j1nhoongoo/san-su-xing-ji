import PersonAvatar from '../components/PersonAvatar';
import type { PersonId } from '../types';
import { PEOPLE, hasDied } from '../data';
import { routeColorVar } from '../utils/style';

interface Props {
  year: number | null;
  activePersonId: PersonId | 'all';
  onChange: (id: PersonId | 'all') => void;
}

/**
 * 人物栏：三人同行 + 三苏人物卡
 *
 * 「三人同行」与三苏并列于同一列表（皆无边框），不再是列表上方单独的控制件。
 * 每张卡含画像（见 data/portraits.ts，为 AI 生成的示意性肖像、非历史画像）、
 * 姓名、生卒、一句生平与识别色。点击即突出该人路线并弱化另外两人。
 */
export default function PersonFilter({ year, activePersonId, onChange }: Props) {
  return (
    <div className="filter" role="group" aria-label="人物筛选">
      <ul className="filter__list">
        <li>
          <button
            type="button"
            className={`filter__item filter__item--all${activePersonId === 'all' ? ' is-active' : ''}`}
            onClick={() => onChange('all')}
            aria-pressed={activePersonId === 'all'}
          >
            {/* 三道识别色短横线，与各人条目右侧色标同理，表示三人行迹同时显示 */}
            <span className="filter__all-marks" aria-hidden="true">
              {PEOPLE.map((p) => (
                <i key={p.id} style={routeColorVar(p.color)} />
              ))}
            </span>
            <span className="filter__text">
              <span className="filter__name">三人同行</span>
              <span className="filter__tagline">三苏行迹同时显示</span>
            </span>
          </button>
        </li>
        {PEOPLE.map((person) => {
          const deceased = year !== null && hasDied(person.id, year);
          const active = activePersonId === person.id;
          return (
            <li key={person.id}>
              <button
                type="button"
                className={`filter__item${deceased ? ' is-deceased' : ''}${active ? ' is-active' : ''}`}
                style={routeColorVar(person.color)}
                onClick={() => onChange(person.id)}
                aria-pressed={active}
              >
                <PersonAvatar
                  personId={person.id}
                  color={person.color}
                  size={38}
                  className="filter__avatar"
                />
                <span className="filter__text">
                  <span className="filter__name">{person.name}{year !== null && year < person.birth.year && <small className="death-note">未出生</small>}{deceased && <small className="death-note">已卒</small>}</span>
                  <span className="filter__years">
                    （{person.birth.year}—{person.death.year}）
                  </span>
                </span>
                <span className="filter__tagline">{person.tagline}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
