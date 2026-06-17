import React from 'react';

interface PerformanceMeterProps {
  label: string;
  value: number;
  max?: number;
  color?: 'cyan' | 'violet' | 'emerald' | 'amber';
  formatter?: (val: number) => string;
}

export const PerformanceMeter: React.FC<PerformanceMeterProps> = ({
  label,
  value,
  max = 100,
  color = 'cyan',
  formatter = (val) => `${val}%`
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div className="performance-meter">
      <div className="meter-info">
        <span className="meter-label">{label}</span>
        <span>{formatter(value)}</span>
      </div>
      <div className="meter-bar-bg">
        <div 
          className={`meter-bar-fill fill-${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
export default PerformanceMeter;
