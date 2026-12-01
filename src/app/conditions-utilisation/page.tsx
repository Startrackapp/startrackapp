import Link from "next/link";
import { MobileShell } from "@/components/layout/MobileShell";
import { TERMS_EFFECTIVE_DATE } from "@/lib/terms";

const sections = [
  {
    title: "1. Objet du service",
    paragraphs: [
      "Startrack permet de suivre des artistes et des albums, de noter des écoutes, de publier des avis et d’échanger avec des amis autour de la musique.",
      "Le service peut évoluer. Certaines informations musicales, images et pochettes sont fournies par des services tiers et restent la propriété de leurs ayants droit.",
    ],
  },
  {
    title: "2. Âge et compte",
    paragraphs: [
      "Tu dois avoir au moins 16 ans pour créer un compte. En t’inscrivant, tu confirmes remplir cette condition.",
      "Tu t’engages à fournir des informations exactes, à garder tes identifiants confidentiels et à ne pas usurper l’identité d’une autre personne. Tu es responsable de l’activité effectuée depuis ton compte.",
    ],
  },
  {
    title: "3. Règles d’utilisation",
    paragraphs: [
      "Tu ne peux pas utiliser Startrack pour enfreindre la loi, porter atteinte aux droits d’autrui, harceler ou menacer une personne, diffuser du contenu illicite, envoyer des messages abusifs ou perturber le fonctionnement du service.",
      "Tu restes responsable des avis, informations de profil, images et messages que tu publies ou envoies. Ne partage que des contenus que tu as le droit d’utiliser et évite de publier des données personnelles concernant autrui sans autorisation.",
    ],
  },
  {
    title: "4. Contenus des utilisateurs",
    paragraphs: [
      "Tu conserves les droits que tu détiens sur tes contenus. Pour faire fonctionner Startrack, tu autorises l’hébergement, la reproduction technique et l’affichage de ces contenus dans le service, auprès des personnes auxquelles ils sont destinés. Cette autorisation est non exclusive et limitée à la durée nécessaire à leur présence dans Startrack.",
      "Les avis peuvent être visibles par les autres utilisateurs du service. Les messages sont destinés aux personnes de la conversation. Tu peux demander la suppression de ton compte depuis les paramètres ; cette action est irréversible et entraîne la suppression des données Startrack associées au compte.",
    ],
  },
  {
    title: "5. Catalogue musical et services tiers",
    paragraphs: [
      "Les noms d’artistes, informations d’albums, images et autres éléments du catalogue peuvent provenir de services tiers. Ils sont présentés à des fins d’identification et de suivi musical ; Startrack ne revendique aucun droit de propriété sur ces éléments.",
      "La disponibilité de ces éléments dépend notamment des fournisseurs concernés. L’utilisation de leurs services peut aussi être soumise à leurs propres conditions.",
    ],
  },
  {
    title: "6. Disponibilité et responsabilité",
    paragraphs: [
      "Startrack est fourni sans garantie de disponibilité continue ou sans erreur. Des interruptions, évolutions ou suppressions de fonctionnalités peuvent survenir, notamment pour des raisons techniques ou liées à un fournisseur tiers.",
      "Ces conditions ne limitent pas les droits et garanties qui ne peuvent pas être exclus par la loi applicable. Chaque partie reste responsable dans les limites prévues par cette loi.",
    ],
  },
  {
    title: "7. Éditeur, contact et droit applicable",
    paragraphs: [
      "Éditeur : Lucie Flohic.",
      "Pour toute question concernant ces conditions ou le service, écris à startracont@gmail.com.",
      "Les présentes conditions sont régies par le droit français, sans priver l’utilisateur des dispositions impératives qui lui sont applicables. En cas de difficulté, les parties sont invitées à rechercher d’abord une solution amiable.",
    ],
  },
];

export default function ConditionsUtilisationPage() {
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
          Conditions d’utilisation
        </h1>
        <p className="mt-2 text-xs text-bg-light/60">
          En vigueur depuis le {TERMS_EFFECTIVE_DATE}
        </p>
        <p className="mt-5 text-sm leading-6 text-bg-light/80">
          En cochant la case correspondante lors de l’inscription, tu acceptes les
          présentes conditions. Lis-les attentivement avant de créer ton compte.
        </p>
        <div className="mt-7 space-y-6">
          {sections.map((section, index) => (
            <section
              key={section.title}
              aria-labelledby={`terms-heading-${index}`}
            >
              <h2
                id={`terms-heading-${index}`}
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
          Ces conditions ne remplacent pas une notice d’information sur les données
          personnelles ni les mentions légales qui pourraient être requises pour
          l’exploitation du service.
        </p>
      </article>
    </MobileShell>
  );
}
