import ReCAPTCHA from "react-google-recaptcha";

function onChange(value) {
  console.log("Captcha value:", value);
}

const Page = ({ RECAPTCHA_KEY }) => {
  if (!RECAPTCHA_KEY) {
    return <p>請設定 RECAPTCHA_KEY 後重新建置，以啟用 reCAPTCHA。</p>;
  }

  return (
    <>
      TEST RECAPTCHA_KEY
      <ReCAPTCHA sitekey={RECAPTCHA_KEY} onChange={onChange} />
    </>
  );
};

export default Page;

export async function getStaticProps() {
  const RECAPTCHA_KEY = process.env.RECAPTCHA_KEY?.trim() || null;

  return { props: { RECAPTCHA_KEY } };
}
