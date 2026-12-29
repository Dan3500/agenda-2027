import Link from "next/link";
import { Cover } from "./_ui/cover";
import { textLink } from "./_ui/styles";

export default function NotFound() {
  return (
    <Cover title="Esta página no existe">
      <Link href="/" className={`${textLink} mt-4`}>
        Ir a la agenda
      </Link>
    </Cover>
  );
}
