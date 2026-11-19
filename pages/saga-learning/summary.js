export { default } from "./index";

export function getServerSideProps() {
  return { props: { summary: true } };
}
