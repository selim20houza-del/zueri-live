import Header from "@/components/Header";
import { getLang } from "@/lib/lang";
import SubmitForm from "./SubmitForm";

export default async function SubmitPage() {
  const lang = await getLang();
  return (
    <>
      <Header />
      <div className="page dbody">
        <h2>{lang === "de" ? "Event einreichen" : "Submit an event"}</h2>
        <SubmitForm />
      </div>
    </>
  );
}
