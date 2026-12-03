import { redirect } from 'next/navigation';

/** Os convites passaram a ser geridos com os convidados, na mesma página. */
export default function InvitationsPage() {
  redirect('/dashboard/guests');
}
