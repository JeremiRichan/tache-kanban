import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const users = [
  { name: 'Alice Martin', email: 'alice@kanban.dev', avatarColor: '#6366f1' },
  { name: 'Bruno Diallo', email: 'bruno@kanban.dev', avatarColor: '#10b981' },
  { name: 'Chloé Nguyen', email: 'chloe@kanban.dev', avatarColor: '#f59e0b' },
  { name: 'David Okafor', email: 'david@kanban.dev', avatarColor: '#ef4444' },
];

async function main() {
  // Seed idempotent : rejouable à chaque `pnpm db:setup` sans créer de doublons.
  const createdUsers = await Promise.all(
    users.map((user) =>
      prisma.user.upsert({
        where: { email: user.email },
        update: { name: user.name, avatarColor: user.avatarColor },
        create: user,
      }),
    ),
  );

  const taskCount = await prisma.task.count();
  if (taskCount > 0) {
    console.log(`Seed ignoré : ${taskCount} tâche(s) déjà présente(s).`);
    return;
  }

  await prisma.task.createMany({
    data: [
      {
        title: 'Mettre en place le monorepo',
        description: 'Créer la structure apps/api et apps/web avec les scripts racine.',
        status: 'DONE',
        priority: 'HIGH',
        assigneeId: createdUsers[0].id,
      },
      {
        title: 'Concevoir le modèle de données',
        description:
          'Définir les entités User et Task, leurs relations et les règles de validation.',
        status: 'DONE',
        priority: 'MEDIUM',
        assigneeId: createdUsers[1].id,
      },
      {
        title: 'Documenter l’API avec Swagger',
        description: 'Exposer /docs et décrire les DTO, les filtres et les codes de retour.',
        status: 'IN_PROGRESS',
        priority: 'LOW',
        assigneeId: createdUsers[2].id,
      },
      {
        title: 'Implémenter le glisser-déposer',
        description: 'Permettre de déplacer une carte entre les colonnes avec @dnd-kit.',
        status: 'TODO',
        priority: 'MEDIUM',
        assigneeId: createdUsers[3].id,
      },
      {
        title: 'Écrire les tests end-to-end',
        description: 'Couvrir le parcours CRUD complet avec Jest et Supertest.',
        status: 'TODO',
        priority: 'HIGH',
        assigneeId: null,
      },
      {
        title: 'Soigner l’accessibilité du board',
        description: 'Navigation clavier, labels ARIA et contrastes suffisants.',
        status: 'TODO',
        priority: 'LOW',
        assigneeId: null,
      },
    ],
  });

  console.log(`Seed terminé : ${createdUsers.length} utilisateurs et 6 tâches créés.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
