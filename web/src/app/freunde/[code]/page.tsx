import Header from "@/components/Header";
import { InviteAccept } from "@/components/Friends";

export const metadata = { title: "Freundschafts-Einladung · Place to be" };

// Einladungs-Link von Freunden: /freunde/<code>
export default async function InvitePage(props: PageProps<"/freunde/[code]">) {
  const { code } = await props.params;
  return (
    <>
      <Header />
      <InviteAccept code={code.slice(0, 40)} />
    </>
  );
}
