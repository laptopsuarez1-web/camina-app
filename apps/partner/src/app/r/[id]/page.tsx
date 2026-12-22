import { OpenInApp } from '@/components/OpenInApp';

export default async function ReferralPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <OpenInApp
      path="r"
      id={id}
      title="Te invitaron a caminar"
      text="Sal, muévete y conoce tu ciudad con tus amigos. Cada paso suma Puntos."
    />
  );
}
