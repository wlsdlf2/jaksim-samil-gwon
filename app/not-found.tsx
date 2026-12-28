import Link from "next/link";
export default function NotFound() {
  return (
    <section className="lead">
      <h1>없는 표입니다</h1>
      <p>주소가 잘렸는지 확인해 보세요. 새로 끊는 데는 몇 초면 됩니다.</p>
      <Link className="btn" href="/">결심 고르기</Link>
    </section>
  );
}
