import Link from "next/link";
import { MobileShell } from "@/components/layout/MobileShell";

const sections = [
  {
    title: "Qui est responsable de tes données ?",
    paragraphs: [
      "Le responsable du traitement est Lucie Flohic. Pour toute question ou demande concernant tes données, écris à startracont@gmail.com.",
    ],
  },
  {
    title: "Quelles données sont utilisées, et pourquoi ?",
    paragraphs: [
      "Pour créer et sécuriser ton compte, Supabase traite ton adresse e-mail, ton identifiant de compte et les informations nécessaires à l’authentification.",
      "Pour faire fonctionner le réseau musical, Startrack enregistre les informations de profil que tu fournis, tes albums suivis, listes, collection, artistes suivis, avis, relations d’amitié et messages.",
      "Les profils et avis sont visibles par les personnes connectées à Startrack. Les messages sont accessibles aux participants de la conversation. Évite de publier des informations sensibles dans ton profil ou tes messages.",
      "Les données sont utilisées pour fournir les fonctions demandées, enregistrer tes préférences et protéger le service. Aucun outil publicitaire ou de mesure d’audience n’est configuré dans le code de l’application.",
    ],
  },
  {
    title: "Services utilisés",
    paragraphs: [
      "Supabase fournit l’authentification et la base de données. Le projet est configuré en France, selon les informations communiquées par l’éditeur.",
      "Vercel héberge l’application et traite les requêtes techniques nécessaires à son fonctionnement. Les journaux techniques et leurs durées de conservation dépendent de la configuration et des règles du fournisseur.",
      "Deezer fournit le catalogue musical. Les recherches de catalogue transmettent à son API le texte recherché ; l’application ne lui transmet pas ton adresse e-mail ni ton identifiant de compte dans ces requêtes.",
    ],
  },
  {
    title: "Cookies, stockage et permissions",
    paragraphs: [
      "Aucun traceur publicitaire ou analytique n’est configuré dans le dépôt. Supabase conserve une session d’authentification dans le stockage local du navigateur pour que tu restes connecté ; ce stockage est nécessaire au compte.",
      "Startrack ne demande pas l’accès à la caméra, au micro, à la localisation, aux capteurs ni aux notifications système. Le choix d’une photo se fait ponctuellement via le sélecteur de fichiers de l’appareil.",
      "La version web n’accède pas aux réglages Wi-Fi, données mobiles ou VPN et ne fournit pas de mode d’économie en arrière-plan, de plein écran ou de Picture-in-Picture contrôlé par l’application.",
    ],
  },
  {
    title: "Durée de conservation et suppression",
    paragraphs: [
      "Les données du compte restent utilisées tant que le compte existe. Tu peux demander une copie depuis les paramètres et supprimer ton compte depuis ce même écran ; cette suppression efface le compte et les données Startrack qui lui sont liées.",
      "Les sauvegardes et journaux techniques des fournisseurs peuvent suivre leurs propres durées de conservation. Ces durées dépendent des paramètres du projet et des conditions de Vercel et Supabase.",
    ],
  },
  {
    title: "Tes droits",
    paragraphs: [
      "Tu peux demander l’accès à tes données, leur rectification, leur effacement, la limitation de certains traitements, t’opposer à certains traitements et exercer le droit à la portabilité lorsque celui-ci s’applique.",
      "L’export et la suppression sont accessibles dans Paramètres. Pour les autres demandes, écris à startracont@gmail.com. Tu peux aussi déposer une réclamation auprès de la CNIL.",
    ],
  },
];

export default function ConfidentialitePage() {
  return (
    <MobileShell showTopBar={false} showNav={false} noPadding>
      <article className="px-5 pb-10 pt-7 text-bg-light">
        <Link
          href="/inscription"
          className="mb-6 inline-flex min-h-10 items-center text-sm text-text-main underline underline-offset-4"
        >
          Retour à l’inscription
        </Link>
        <h1 className="font-display text-[32px] leading-tight startrack-gradient-text">
          Notice de confidentialité
        </h1>
        <p className="mt-2 text-xs text-bg-light/60">
          Mise à jour : 7 décembre 2026
        </p>
        <p className="mt-5 text-sm leading-6 text-bg-light/80">
          Cette notice explique quelles données Startrack utilise et comment
          exercer tes droits. L’interface est actuellement disponible en français.
        </p>
        <div className="mt-7 space-y-6">
          {sections.map((section, index) => (
            <section
              key={section.title}
              aria-labelledby={`privacy-heading-${index}`}
            >
              <h2
                id={`privacy-heading-${index}`}
                className="font-display text-lg text-text-main"
              >
                {section.title}
              </h2>
              <div className="mt-2 space-y-3 text-sm leading-6 text-bg-light/80">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
        <p className="mt-8 border-t border-bg-light/15 pt-4 text-xs leading-5 text-bg-light/60">
          Les durées exactes des journaux et sauvegardes dépendent des réglages des
          fournisseurs d’hébergement. Vérifie ces réglages dans les comptes Vercel
          et Supabase avant toute mise en production.
        </p>
      </article>
    </MobileShell>
  );
}
