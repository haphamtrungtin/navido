import { notFound } from 'next/navigation';
import { Operations } from '@/features/operations/operations';
export default function Page() {
  if (process.env.MENU_BACKEND !== 'postgres') notFound();
  return <Operations />;
}
