export default function Page() {
  return (
    <main className="z-auth">
      <h1 className="z-heading">Privacy & terms</h1>
      <p>
        Guest recipes, lists, preferences and plans are saved in this browser. Clear site data to erase
        them. A running timer uses the current browser tab.
      </p>
      <p>
        Signing in uses Supabase for email authentication, your profile, cooking preferences and kitchen
        data. When account storage is unavailable, kitchen changes may stay on this device.
      </p>
      <p>
        Voice is optional. Your browser’s recognition service may process nearby audio while listening.
        Turn off the microphone to stop listening. Zest does not save raw audio.
      </p>
      <p>
        Sira matches questions to recipes and cooking advice in this browser. On supported devices, optional on-device AI uses the
        browser’s model. Enabling OpenAI answers sends your question, up to three previous exchanges and the recipe context to OpenAI.
        Live voice conversations share audio, messages and the current recipe with OpenAI.
      </p>
      <p>
        Always verify ingredients, allergies, cross-contact and food safety independently. AI can make
        mistakes.
      </p>
      <p>
        Zest is a portfolio project for personal use. Treat its suggestions as general cooking guidance.
        Avoid entering sensitive information in chat.
      </p>
      <a className="z-auth-link" href="/">
        Back to Zest
      </a>
    </main>
  );
}
