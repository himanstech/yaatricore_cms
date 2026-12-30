'use client';

import './MuiLoaders.css';

import CircularProgress from '@mui/material/CircularProgress';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';

const SKELETON_SX = {
  bgcolor: 'rgba(148, 163, 184, 0.12)',
  '&::after': {
    background:
      'linear-gradient(90deg, transparent, rgba(255, 61, 154, 0.08), transparent)',
  },
};

export function AppLoader({ label = 'Loading YatraCore Admin Console...' }) {
  return (
    <div className="mui-app-loader" role="status" aria-live="polite">
      <div className="mui-app-loader__card">
        <CircularProgress
          size={40}
          thickness={4}
          sx={{ color: '#ff3d9a' }}
        />
        <div className="mui-app-loader__brand">
          Yatra<span>Core</span>
        </div>
        <p className="mui-app-loader__text">{label}</p>
      </div>
    </div>
  );
}

export function TopProgressLoader() {
  return (
    <div className="mui-top-progress" aria-label="Loading data">
      <LinearProgress
        sx={{
          height: 3,
          bgcolor: 'rgba(255, 61, 154, 0.14)',
          '& .MuiLinearProgress-bar': {
            bgcolor: '#ff3d9a',
          },
        }}
      />
    </div>
  );
}

export function ButtonSpinner({ size = 14, color = 'inherit' }) {
  return <CircularProgress size={size} thickness={4.5} sx={{ color }} />;
}

export function PageSkeleton({ variant = 'list', rows = 5 }) {
  if (variant === 'dashboard') {
    return (
      <div className="mui-skeleton-stack" aria-busy="true" aria-label="Loading dashboard">
        <div className="mui-skeleton-kpi-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={`kpi1-${i}`} className="mui-skeleton-card">
              <Skeleton variant="text" width="48%" height={14} animation="wave" sx={SKELETON_SX} />
              <Skeleton variant="text" width="36%" height={36} animation="wave" sx={SKELETON_SX} />
              <Skeleton variant="text" width="62%" height={12} animation="wave" sx={SKELETON_SX} />
            </div>
          ))}
        </div>
        <div className="mui-skeleton-kpi-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={`kpi2-${i}`} className="mui-skeleton-card mui-skeleton-card--row">
              <div>
                <Skeleton variant="text" width={92} height={14} animation="wave" sx={SKELETON_SX} />
                <Skeleton variant="text" width={44} height={30} animation="wave" sx={SKELETON_SX} />
              </div>
              <Skeleton variant="rounded" width={38} height={38} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '12px' }} />
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card__header">
            <div>
              <Skeleton variant="text" width={190} height={22} animation="wave" sx={SKELETON_SX} />
              <Skeleton variant="text" width={150} height={14} animation="wave" sx={SKELETON_SX} />
            </div>
            <Skeleton variant="rounded" width={110} height={28} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '999px' }} />
          </div>
          <div className="card__divider-list">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={`dash-row-${i}`} className="mui-skeleton-row">
                <div className="mui-skeleton-row__main">
                  <Skeleton variant="text" width="42%" height={20} animation="wave" sx={SKELETON_SX} />
                  <Skeleton variant="text" width="70%" height={14} animation="wave" sx={SKELETON_SX} />
                </div>
                <Skeleton variant="rounded" width={96} height={36} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '12px' }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="mui-skeleton-stack" aria-busy="true" aria-label="Loading table">
        <div className="mui-skeleton-toolbar">
          <Skeleton variant="rounded" height={40} animation="wave" sx={{ ...SKELETON_SX, flex: 1, borderRadius: '12px' }} />
          <Skeleton variant="rounded" width={130} height={40} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '12px' }} />
          <Skeleton variant="rounded" width={104} height={40} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '12px' }} />
        </div>
        <div className="card card--padded mui-skeleton-stack">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={`tbl-row-${i}`} className="mui-skeleton-table-row">
              <Skeleton variant="rounded" width={72} height={24} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '8px' }} />
              <div className="mui-skeleton-row__main">
                <Skeleton variant="text" width="52%" height={18} animation="wave" sx={SKELETON_SX} />
                <Skeleton variant="text" width="38%" height={13} animation="wave" sx={SKELETON_SX} />
              </div>
              <Skeleton variant="rounded" width={92} height={28} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '999px' }} />
              <Skeleton variant="rounded" width={110} height={34} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '10px' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'detail') {
    return (
      <div className="card card--padded mui-skeleton-stack" aria-busy="true" aria-label="Loading details">
        <Skeleton variant="rounded" height={240} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '16px' }} />
        <div className="mui-skeleton-row">
          <div className="mui-skeleton-row__main">
            <Skeleton variant="text" width="34%" height={18} animation="wave" sx={SKELETON_SX} />
            <Skeleton variant="text" width="60%" height={34} animation="wave" sx={SKELETON_SX} />
            <Skeleton variant="text" width="85%" height={16} animation="wave" sx={SKELETON_SX} />
          </div>
          <Skeleton variant="rounded" width={220} height={116} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '16px' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="mui-skeleton-stack" aria-busy="true" aria-label="Loading list">
      <div className="mui-skeleton-toolbar">
        <Skeleton variant="rounded" height={40} animation="wave" sx={{ ...SKELETON_SX, flex: 1, borderRadius: '12px' }} />
        <Skeleton variant="rounded" width={140} height={40} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '12px' }} />
        <Skeleton variant="rounded" width={120} height={40} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '12px' }} />
      </div>
      <div className="card">
        <div className="card__header">
          <div>
            <Skeleton variant="text" width={160} height={22} animation="wave" sx={SKELETON_SX} />
            <Skeleton variant="text" width={240} height={14} animation="wave" sx={SKELETON_SX} />
          </div>
        </div>
        <div className="card__divider-list">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={`list-row-${i}`} className="mui-skeleton-row">
              <div className="mui-skeleton-row__left">
                <Skeleton variant="rounded" width={38} height={38} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '12px', flexShrink: 0 }} />
                <div className="mui-skeleton-row__main">
                  <Skeleton variant="text" width="38%" height={20} animation="wave" sx={SKELETON_SX} />
                  <Skeleton variant="text" width="66%" height={14} animation="wave" sx={SKELETON_SX} />
                </div>
              </div>
              <div className="mui-skeleton-row__actions">
                <Skeleton variant="rounded" width={38} height={38} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '12px' }} />
                <Skeleton variant="rounded" width={96} height={38} animation="wave" sx={{ ...SKELETON_SX, borderRadius: '12px' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default PageSkeleton;
