import '@fontsource/noto-sans-jp/400.css';
import '@fontsource/noto-sans-jp/700.css';
import '@fontsource/noto-sans-jp/900.css';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { App, HotState } from './App';

const root = createRoot(document.getElementById('root')!);
const start = (data?: HotState) => root.render(<App initial={data && typeof data === 'object' && data.screen ? data : undefined} />);
const hot = (window as any).claude?.hot;
if (hot?.ready) hot.ready(start);
else start(hot?.data);
