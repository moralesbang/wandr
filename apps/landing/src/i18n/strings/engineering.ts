import type { Locale } from '../locales'

export type EngineeringDecision = {
  title: string
  problem: string
  choice: string
  tradeoff: string
  links: string[]
}

export type EngineeringStrings = {
  eyebrow: string
  title: string
  intro: string
  labels: { problem: string; choice: string; tradeoff: string }
  linksLabel: string
  decisions: [
    EngineeringDecision,
    EngineeringDecision,
    EngineeringDecision,
    EngineeringDecision,
    EngineeringDecision,
  ]
  build: { title: string; body: string; links: string[] }
}

export const engineeringLinks = {
  decisions: [
    [
      'https://github.com/moralesbang/wandr/blob/main/knowledge/standards/lint-rules.md',
      'https://github.com/moralesbang/wandr/tree/main/packages/oxlint-plugin-wandr',
    ],
    [
      'https://github.com/moralesbang/wandr/blob/main/docs/04-flows.md#2-the-map-editor',
      'https://github.com/moralesbang/wandr/blob/main/apps/web/src/features/walk/resolve-gesture.utils.ts',
    ],
    [
      'https://github.com/moralesbang/wandr/blob/main/docs/adr/0001-session-token-is-an-id-and-a-hashed-secret.md',
    ],
    [
      'https://github.com/moralesbang/wandr/blob/main/docs/adr/0003-a-walk-date-is-a-calendar-day.md',
    ],
    [
      'https://github.com/moralesbang/wandr/blob/main/docs/05-architecture.md#5-the-privatepublic-boundary',
    ],
  ],
  build: ['https://github.com/moralesbang/wandr/blob/main/docs/06-sdlc.md'],
}

export const engineeringStrings = {
  en: {
    eyebrow: 'Under the hood',
    title: 'A small app. Thoughtful engineering.',
    intro:
      'One person, six build days and an AI agent, so every decision is written down: what it costs, what it gives up, and when to revisit it. A few of them:',
    labels: { problem: 'The problem', choice: 'The choice', tradeoff: 'The trade-off' },
    linksLabel: 'Links',
    decisions: [
      {
        title: 'Conventions that fail the build',
        problem:
          'An agent writes most of the lines. A rule kept in a prompt or a review checklist drifts the moment nobody is looking.',
        choice:
          'Each convention an agent breaks becomes an oxlint rule in a local plugin, with its own tests, set to error in CI. The codebase learns to reject the mistake.',
        tradeoff: 'Every rule costs time to write and test before it saves any.',
        links: ['The lint-rules standard', 'The plugin'],
      },
      {
        title: 'Panning is never editing',
        problem:
          'On a phone, the same drag can mean “move the map” or “move the route”, and a finger hides the point it touches.',
        choice:
          'What a tap or a drag does is one pure function, `resolveGesture(tool, target, gesture)`, tested row by row against the tools table in the flows. The map only reports gestures.',
        tradeoff:
          'The rule is testable without a browser, but touch still has to be checked by hand on a real phone.',
        links: ['The map editor’s rules', 'resolveGesture'],
      },
      {
        title: 'A session is an ID and a hashed secret',
        problem: 'A leaked sessions table shouldn’t be a table of live sessions.',
        choice:
          'The cookie holds an ID and a secret; the database stores only the secret’s SHA-256, compared in constant time. No JWT, so signing out ends a session at once.',
        tradeoff: 'Changing the format signs everyone out.',
        links: ['ADR 0001'],
      },
      {
        title: 'A walk’s date is a calendar day',
        problem: 'A timestamp shows the wrong day for an evening walk west of Greenwich.',
        choice:
          'The date travels as `YYYY-MM-DD` and is stored as a Postgres date. Only the browser knows your today, so it picks the default.',
        tradeoff:
          'Walks on the same day can’t be ordered by time; a walk has no meaningful time anyway.',
        links: ['ADR 0003'],
      },
      {
        title: 'Privacy in one place',
        problem:
          'A shared page must never show more than the walker chose: not the start, not the end, not the author.',
        choice:
          'Every shared page will read through one projection whose output passes a zod allowlist, so a query that reads too much still can’t send it. No internal ID leaves.',
        tradeoff: 'Designed and documented; being built now, with tests that defend it.',
        links: ['The private/public boundary'],
      },
    ],
    build: {
      title: 'How it gets built',
      body: 'Each feature goes through six stages, each a fresh agent session: spec, plan, build, verify, ship and a retro. I approve the spec, the plan and the pull request; a separate agent that never saw the build checks the work against the issue, not against the plan.',
      links: ['The development life cycle'],
    },
  },
  es: {
    eyebrow: 'Bajo el capó',
    title: 'Una app pequeña. Ingeniería cuidadosa.',
    intro:
      'Una persona, seis días de construcción y un agente de IA, así que cada decisión queda por escrito: lo que cuesta, a qué renuncia y cuándo revisarla. Algunas de ellas:',
    labels: { problem: 'El problema', choice: 'La decisión', tradeoff: 'La contrapartida' },
    linksLabel: 'Enlaces',
    decisions: [
      {
        title: 'Convenciones que hacen fallar la compilación',
        problem:
          'Un agente escribe la mayoría de las líneas. Una regla guardada en un prompt o en una lista de revisión deja de cumplirse en cuanto nadie mira.',
        choice:
          'Cada convención que rompe un agente se convierte en una regla de oxlint en un plugin local, con sus propias pruebas, configurada como error en CI. El código aprende a rechazar el error.',
        tradeoff: 'Cada regla toma tiempo de escribir y probar antes de ahorrar algo.',
        links: ['El estándar de reglas de lint', 'El plugin'],
      },
      {
        title: 'Desplazar nunca es editar',
        problem:
          'En un teléfono, el mismo arrastre puede significar “mover el mapa” o “mover la ruta”, y un dedo tapa el punto que toca.',
        choice:
          'Lo que hace un toque o un arrastre es una sola función pura, `resolveGesture(tool, target, gesture)`, probada fila por fila contra la tabla de herramientas de los flujos. El mapa solo reporta gestos.',
        tradeoff:
          'La regla se puede probar sin navegador, pero el tacto todavía hay que revisarlo a mano en un teléfono real.',
        links: ['Las reglas del editor de mapas', 'resolveGesture'],
      },
      {
        title: 'Una sesión es un ID y un secreto con hash',
        problem: 'Una tabla de sesiones filtrada no debería ser una tabla de sesiones activas.',
        choice:
          'La cookie guarda un ID y un secreto; la base de datos guarda solo el SHA-256 del secreto, comparado en tiempo constante. Sin JWT, así que cerrar sesión termina la sesión al instante.',
        tradeoff: 'Cambiar el formato cierra la sesión de todos.',
        links: ['ADR 0001'],
      },
      {
        title: 'La fecha de una caminata es un día del calendario',
        problem:
          'Una marca de tiempo muestra el día equivocado en una caminata nocturna al oeste de Greenwich.',
        choice:
          'La fecha viaja como `YYYY-MM-DD` y se guarda como un date de Postgres. Solo el navegador sabe qué día es para ti, así que él propone la fecha por defecto.',
        tradeoff:
          'Las caminatas del mismo día no se pueden ordenar por hora; de todos modos, la hora de una caminata no dice mucho.',
        links: ['ADR 0003'],
      },
      {
        title: 'La privacidad en un solo lugar',
        problem:
          'Una página compartida nunca debe mostrar más de lo que eligió quien caminó: ni el inicio, ni el final, ni la autoría.',
        choice:
          'Cada página compartida leerá a través de una sola proyección cuya salida pasa por una lista de permitidos de zod, así que una consulta que lee de más igual no puede enviarlo. Ningún ID interno sale.',
        tradeoff:
          'Diseñado y documentado; se está construyendo ahora, con pruebas que lo defienden.',
        links: ['El límite entre lo privado y lo público'],
      },
    ],
    build: {
      title: 'Cómo se construye',
      body: 'Cada funcionalidad pasa por seis etapas, cada una en una sesión nueva del agente: especificación, plan, construcción, verificación, entrega y una retro. Yo apruebo la especificación, el plan y el pull request; otro agente que nunca vio la construcción revisa el trabajo contra el issue, no contra el plan.',
      links: ['El ciclo de vida del desarrollo'],
    },
  },
} satisfies Record<Locale, EngineeringStrings>
