(function () {
    "use strict";

    var DICT = {
    "Technicien": "Technician",
    "Utilisateur": "User",
    "Statut": "Status",
    "Titre": "Title",
    "Pas encore traitée": "Not yet processed",
    "Matériel": "Hardware",
    "Logiciel": "Software",
    "Réseau": "Network",
    "Accès": "Access",
    "Référence": "Reference",
    "Actions": "Actions",
    "Résolue": "Resolved",
    "Annuler": "Cancel",
    "Supprimer": "Delete",
    "En cours": "In progress",
    "En cours de traitement": "In progress",
    "Se connecter": "Log in",
    "Toutes les réclamations": "All requests",
    "Réclamations récentes": "Recent requests",
    "Modifier": "Edit",
    "-- Sélectionnez un type --": "-- Select a type --",
    "Désapprouvée": "Rejected",
    "Créateur": "Created by",
    "Résolues": "Resolved",
    "Nouvelle réclamation": "New request",
    "Approuvée": "Approved",
    "Aucune réclamation": "No requests",
    "Mes Réclamations": "My Requests",
    "Pas de solution": "No solution",
    "Clôturée": "Closed",
    "Afficher le mot de passe": "Show password",
    "Nom complet": "Full name",
    "Rôle": "Role",
    "Créée le": "Created on",
    "Gérer les utilisateurs": "Manage users",
    "Nom": "Name",
    "Créer mon espace": "Create my account",
    "Réclamation": "Request",
    "Action": "Action",
    "Créer une nouvelle réclamation": "Create a new request",
    "Voir toutes mes réclamations": "View all my requests",
    "Détails": "Details",
    "Actions correctives": "Corrective actions",
    "Déconnexion": "Sign out",
    "Fermer": "Close",
    "Nouvelle Réclamation": "New Request",
    "En attente": "Pending",
    "Type d'action": "Action type",
    "Informations de la demande": "Request information",
    "La description est requise.": "Description is required.",
    "L'email est requis.": "Email is required.",
    "Adresse email invalide.": "Invalid email address.",
    "Retour à l'accueil": "Back to home",
    "Mon profil": "My profile",
    "Retour au tableau de bord": "Back to dashboard",
    "Aucune réclamation enregistrée.": "No requests recorded.",
    "Réclamations": "Requests",
    "Aucune réclamation à afficher pour le moment.": "No requests to display yet.",
    "Voir tout": "View all",
    "Après un changement de rôle, l'utilisateur concerné devra se reconnecter. Si vous modifiez votre propre rôle, vous serez redirigé vers votre nouveau tableau de bord.": "After a role change, the affected user will need to sign in again. If you change your own role, you will be redirected to your new dashboard.",
    "Imprimante indisponible": "Printer unavailable",
    "Accès VPN bloqué": "VPN access blocked",
    "Mot de passe à réinitialiser": "Password needs resetting",
    "Confidentialité": "Privacy",
    "Navigation principale": "Main navigation",
    "Total des réclamations": "Total requests",
    "En attente de prise en charge": "Awaiting assignment",
    "Actuellement traitées": "Currently in progress",
    "Vos 5 demandes les plus récentes.": "Your 5 most recent requests.",
    "Créer une réclamation": "Create a request",
    "Dernière mise à jour": "Last updated",
    "Décision": "Decision",
    "Voulez-vous vraiment supprimer cette réclamation ?": "Are you sure you want to delete this request?",
    "Modifier la réclamation": "Edit request",
    "Enregistrer les modifications": "Save changes",
    "Mes réclamations": "My requests",
    "Liste des réclamations": "Request list",
    "Notifications": "Notifications",
    "Français": "French",
    "Tableau de bord": "Dashboard",
    "Réclamations disponibles": "Available requests",
    "Gérer": "Manage",
    "Voir les réclamations disponibles": "View available requests",
    "Retour à mes réclamations": "Back to my requests",
    "Approbation": "Approval",
    "Clôturer la réclamation": "Close request",
    "Aucune action corrective enregistrée pour le moment.": "No corrective action recorded yet.",
    "Diagnostic": "Diagnosis",
    "Réparation": "Repair",
    "Créez votre première demande pour commencer.": "Create your first request to get started.",
    "Approuver la solution": "Approve solution",
    "Rejeter la solution": "Reject solution",
    "Une erreur est survenue lors de la création de la réclamation. Veuillez réessayer.": "An error occurred while creating the request. Please try again.",
    "Cette réclamation est déjà en cours de traitement et ne peut plus être modifiée.": "This request is already in progress and can no longer be edited.",
    "Seules les réclamations pas encore traitées peuvent être supprimées.": "Only requests that have not yet been processed can be deleted.",
    "Cette réclamation est déjà traitée et ne peut plus être modifiée.": "This request has already been processed and can no longer be edited.",
    "Le nom complet est requis.": "Full name is required.",
    "Le mot de passe est requis.": "Password is required.",
    "Le titre est requis.": "Title is required.",
    "Le titre ne peut pas dépasser 200 caractères.": "Title cannot exceed 200 characters.",
    "Le type est requis.": "Type is required.",
    "Le type ne peut pas dépasser 100 caractères.": "Type cannot exceed 100 characters.",
    "Non assigné": "Unassigned",
    "Accès refusé": "Access denied",
    "Vous n'avez pas les droits nécessaires pour accéder à cette page.": "You do not have permission to access this page.",
    "Bon retour parmi nous": "Welcome back",
    "Connectez-vous pour piloter vos réclamations en temps réel.": "Sign in to manage your requests in real time.",
    "Connexion chiffrée": "Encrypted sign-in",
    "Support réactif": "Responsive support",
    "Suivi complet": "Full tracking",
    "Pas encore de compte ?": "Don't have an account?",
    "Votre mot de passe": "Your password",
    "Informations associées à votre compte HelpDesk.": "Information associated with your HelpDesk account.",
    "Votre compte est actif et prêt à être utilisé.": "Your account is active and ready to use.",
    "Informations personnelles": "Personal information",
    "Détails enregistrés lors de votre inscription.": "Details saved when you registered.",
    "Adresse email": "Email address",
    "La modification des informations du profil sera disponible prochainement.": "Editing profile information will be available soon.",
    "Créez votre compte": "Create your account",
    "Rejoignez HelpDesk en moins d'une minute.": "Join HelpDesk in under a minute.",
    "Créer le compte": "Create account",
    "Prêt à créer": "Ready to create",
    "Déjà inscrit ?": "Already registered?",
    "Votre nom complet": "Your full name",
    "8 caractères minimum": "8 characters minimum",
    "Confirmez le mot de passe": "Confirm password",
    "Consultez toutes les demandes et affectez un technicien.": "Review all requests and assign a technician.",
    "Réclamations du système": "System requests",
    "Exporter en Excel": "Export to Excel",
    "Exporter en PDF": "Export to PDF",
    "Assigner un technicien": "Assign a technician",
    "-- Aucun --": "-- None --",
    "Choisir « Aucun » permet de retirer l'affectation actuelle.": "Choosing “None” removes the current assignment.",
    "Espace Administrateur": "Admin workspace",
    "Vue d'ensemble des utilisateurs et des réclamations de la plateforme.": "Overview of users and requests on the platform.",
    "Utilisateurs": "Users",
    "Comptes enregistrés": "Registered accounts",
    "Membres de l'équipe support": "Support team members",
    "Toutes les demandes": "All requests",
    "Statut différent de clôturée": "Status other than closed",
    "Répartition par type": "Breakdown by type",
    "Types de réclamations sur l'ensemble de la plateforme.": "Request types across the platform.",
    "Utilisateurs récents": "Recent users",
    "Les derniers comptes enregistrés.": "The most recently registered accounts.",
    "Aucun utilisateur.": "No users.",
    "Les dernières demandes déposées.": "The most recently submitted requests.",
    "Aucune réclamation.": "No requests.",
    "Répartition de toutes les réclamations par type": "Breakdown of all requests by type",
    "Modifier un utilisateur": "Edit user",
    "Mettez à jour les informations du compte et son rôle.": "Update the account information and role.",
    "Informations du compte": "Account information",
    "Le rôle détermine les accès de l'utilisateur dans l'application.": "The role determines the user's access in the application.",
    "Enregistrer": "Save",
    "Consultez les comptes, modifiez leurs informations et leurs rôles.": "Review accounts, edit their information and roles.",
    "Tous les utilisateurs": "All users",
    "Note moyenne": "Average rating",
    "La suppression est bloquée si le compte est lié à des réclamations ou à des actions correctives.": "Deletion is blocked if the account is linked to requests or corrective actions.",
    "Vous ne pouvez pas supprimer votre propre compte": "You cannot delete your own account",
    "Supprimer définitivement ce compte ?": "Permanently delete this account?",
    "Chaque réclamation,": "Every request,",
    "suivie jusqu'à": "tracked through to",
    "sa résolution.": "resolution.",
    "Chaque réclamation, suivie jusqu'à sa résolution.": "Every request, tracked through to resolution.",
    "Exemple de suivi": "Tracking example",
    "Données d'exemple": "Sample data",
    "Déposée": "Submitted",
    "À approuver": "Awaiting approval",
    "Évaluée": "Evaluated",
    "1 à approuver": "1 awaiting approval",
    "La clôture attend l'approbation du demandeur.": "Closure awaits the requester's approval.",
    "La demande VPN est résolue et attend l'approbation du demandeur.": "The VPN request is resolved and awaiting the requester's approval.",
    "HelpDesk centralise les demandes de vos utilisateurs, montre leur avancement à chacun et donne aux techniciens une vue claire des actions à mener.": "HelpDesk centralizes your users' requests, shows each person their progress, and gives technicians a clear view of the actions to take.",
    "Un seul outil pour déclarer, suivre et clôturer": "One tool to report, track and close",
    "Nouveau": "New",
    "Un suivi clair pour": "Clear tracking for",
    "chaque demande.": "every request.",
    "Découvrir": "Explore",
    "Fonctionnement": "How it works",
    "FAQ": "FAQ",
    "C'est ici que tout commence": "This is where it all starts",
    "Sans installation, depuis votre navigateur.": "No installation, right from your browser.",
    "HelpDesk · Vue d'ensemble": "HelpDesk · Overview",
    "À traiter": "To process",
    "Des demandes claires, des interventions justes": "Clear requests, the right interventions",
    "Déclarer en quelques champs": "Report in just a few fields",
    "L'utilisateur décrit le problème, choisit son type et envoie sa demande depuis son espace.": "The user describes the problem, chooses its type and submits the request from their workspace.",
    "Voir l'avancement d'un coup d'œil": "See progress at a glance",
    "Le statut de chaque réclamation est visible dans le tableau de bord, avec l'historique des mises à jour.": "Every request's status is visible on the dashboard, along with the update history.",
    "Intervenir au bon moment": "Step in at the right time",
    "Les techniciens voient les demandes qui leur sont confiées et les actions restant à mener.": "Technicians see the requests assigned to them and the actions still to take.",
    "Une seule place pour déclarer, suivre et résoudre chaque demande. Chaque étape reste visible, du premier signalement à la clôture.": "One place to report, track and resolve every request. Every step stays visible, from first report to closure.",
    "Espace de travail": "Workspace",
    "Rechercher une réclamation…": "Search a request…",
    "Déclarer": "Report",
    "Suivre": "Track",
    "Clôturer": "Close",
    "Rôles": "Roles",
    "Installation": "Installation",
    "Utilisateur, technicien, administrateur": "User, technician, administrator",
    "HelpDesk s'utilise dans le navigateur": "HelpDesk runs in the browser",
    "Dernières demandes": "Recent requests",
    "Flux de travail connecté": "Connected workflow",
    "Statut partagé": "Shared status",
    "Approbation requise": "Approval required",
    "// Capacités": "// Capabilities",
    "Visibilité complète": "Full visibility",
    "Trois étapes, zéro complication": "Three steps, no complications",
    "Créez": "Create",
    "Décrivez le problème depuis votre espace utilisateur.": "Describe the problem from your user workspace.",
    "Consultez l'avancement et les mises à jour en un coup d'œil.": "Check progress and updates at a glance.",
    "Décrivez le": "Describe the",
    "problème": "problem",
    "depuis votre espace utilisateur.": "from your user workspace.",
    "Consultez l'": "Review the",
    "avancement": "progress",
    "et les mises à jour en un coup d'œil.": "and updates at a glance.",
    "Résolvez": "Resolve",
    "Le technicien traite la demande et enregistre l'action corrective.": "The technician handles the request and records the corrective action.",
    "Le technicien traite la demande et enregistre l'": "The technician handles the request and records the",
    "action corrective.": "corrective action.",
    "Une demande n'est jamais laissée sans suite": "No request is ever left unanswered",
    "Notification envoyée": "Notification sent",
    "Statut mis à jour": "Status updated",
    "Historique de la demande": "Request history",
    "4 étapes conservées": "4 steps kept",
    "Vues par rôle": "Views by role",
    "Administrateur": "Administrator",
    "Accès adapté": "Tailored access",
    "Une notification à chaque changement": "A notification for every change",
    "Les personnes concernées sont averties dès qu'une réclamation change de statut.": "Stakeholders are notified as soon as a request changes status.",
    "Un historique conservé": "A preserved history",
    "Chaque intervention reste associée à la demande, de la prise en charge à la clôture.": "Every intervention stays linked to the request, from assignment to closure.",
    "Une vue par rôle": "A view for every role",
    "Utilisateurs, techniciens et administrateurs voient les informations utiles à leur travail.": "Users, technicians and administrators see the information useful to their work.",
    "Ce que vous vous demandez avant de commencer": "What you may be wondering before you start",
    "Prêt à garder le fil de chaque demande ?": "Ready to keep track of every request?",
    "Un espace clair pour chaque rôle, du premier signalement à la clôture.": "A clear workspace for every role, from first report to closure.",
    "Conditions d'utilisation": "Terms of use",
    "HelpDesk · Support et réclamations": "HelpDesk · Support and requests",
    "HelpDesk — Gestion des réclamations et support technique": "HelpDesk — Request management and technical support",
    "Centralisez les demandes de vos utilisateurs, suivez leur avancement et donnez aux techniciens une vue claire des actions à mener.": "Centralize your users' requests, track their progress and give technicians a clear view of the actions to take.",
    "Liens légaux": "Legal links",
    "Vue d'ensemble de toutes les réclamations déposées sur la plateforme.": "Overview of all requests submitted on the platform.",
    "Supervision active": "Active oversight",
    "Toutes les demandes enregistrées": "All recorded requests",
    "Non assignées": "Unassigned",
    "Non assignée": "Unassigned",
    "Demandes des utilisateurs, leur statut et les actions possibles.": "User requests, their status and possible actions.",
    "File de traitement": "Processing queue",
    "Aperçu de la table — les réclamations réelles s'afficheront ici.": "Table preview — real requests will appear here.",
    "Liste complète des demandes": "Full list of requests",
    "Actualisation automatique à venir": "Automatic refresh coming soon",
    "Disponible prochainement": "Coming soon",
    "Retrouvez ici l'état de vos réclamations et créez-en de nouvelles.": "Find the status of your requests here and create new ones.",
    "Toutes vos demandes confondues": "All your requests combined",
    "Prises en charge par un technicien": "Handled by a technician",
    "Traitées et clôturées": "Processed and closed",
    "Mes dernières réclamations": "My recent requests",
    "Aucune réclamation pour le moment": "No requests yet",
    "Vos demandes apparaîtront ici avec leur statut dès que vous en créerez une.": "Your requests will appear here with their status as soon as you create one.",
    "Vos réclamations restent privées": "Your requests stay private",
    "Décrivez votre problème ; un code unique sera généré automatiquement.": "Describe your problem; a unique code will be generated automatically.",
    "Informations de la réclamation": "Request information",
    "Les champs marqués d'un astérisque sont obligatoires.": "Fields marked with an asterisk are required.",
    "Créer la réclamation": "Create request",
    "Le référentiel de la réclamation (ex.": "The request reference (e.g.",
    ") est attribué automatiquement. Son statut initial est": ") is assigned automatically. Its initial status is",
    "Ex. : Imprimante indisponible au 2e étage": "E.g.: Printer unavailable on the 2nd floor",
    "Décrivez le problème, le contexte et l'impact rencontré…": "Describe the problem, context and impact…",
    "Retour à la liste": "Back to list",
    "Déposée par": "Submitted by",
    "Technicien assigné": "Assigned technician",
    "Interventions enregistrées par le service technique.": "Interventions recorded by the technical team.",
    "Aucune action corrective n'a encore été enregistrée pour cette réclamation.": "No corrective action has been recorded for this request yet.",
    "Disponible une fois la réclamation résolue.": "Available once the request is resolved.",
    "Vous avez approuvé cette résolution.": "You approved this resolution.",
    "Vous avez rejeté cette résolution.": "You rejected this resolution.",
    "En attente de votre décision.": "Awaiting your decision.",
    "L'approbation sera disponible lorsque la réclamation sera résolue.": "Approval will be available when the request is resolved.",
    "Mettez à jour les informations avant sa prise en charge par un technicien.": "Update the information before a technician takes it on.",
    "Une fois la réclamation en cours de traitement, la modification et la suppression ne sont plus possibles.": "Once the request is in progress, editing and deletion are no longer possible.",
    "Consultez, modifiez et suivez toutes vos demandes.": "Review, edit and track all your requests.",
    "Seules vos réclamations sont affichées ici.": "Only your requests are shown here.",
    "En attente de décision": "Awaiting decision",
    "Créez votre première réclamation pour commencer le suivi.": "Create your first request to start tracking.",
    "Modification et suppression possibles uniquement avant la prise en charge.": "Editing and deletion are only possible before assignment.",
    "Approbation possible uniquement pour les réclamations résolues.": "Approval is only possible for resolved requests.",
    "Une erreur est survenue": "An error occurred",
    "Votre demande n'a pas pu être traitée. Réessayez dans quelques instants.": "Your request could not be processed. Try again in a moment.",
    "Référence de la demande :": "Request reference:",
    "Si le problème persiste, contactez l'administrateur en transmettant la référence ci-dessus.": "If the problem persists, contact the administrator with the reference above.",
    "Informations pour les développeurs": "Developer information",
    "Passer en environnement": "Switch to environment",
    "affiche des détails supplémentaires sur l'erreur.": "displays additional details about the error.",
    "N'activez pas le mode Development en production.": "Do not enable Development mode in production.",
    "Cela peut exposer des informations sensibles. Pour le débogage local, définissez la variable d'environnement": "This may expose sensitive information. For local debugging, set the environment variable",
    ", puis redémarrez l'application.": ", then restart the application.",
    "Chaque réclamation a un statut, un responsable et une suite.": "Every request has a status, an owner and a next step.",
    "HelpDesk garde les demandes visibles du dépôt à la clôture. Les équipes voient ce qui est actionnable, les requesters voient ce qui se passe ensuite.": "HelpDesk keeps requests visible from submission to closure. Teams see what is actionable; requesters see what happens next.",
    "HelpDesk · Suivi en direct": "HelpDesk · Live tracking",
    "2 à traiter": "2 to process",
    "Une file de travail claire": "A clear work queue",
    "Mises à jour visibles en place": "Updates visible in place",
    "Validation avant clôture": "Approval before closure",
    "Aller au contenu principal": "Skip to main content",
    "Votre espace de support": "Your support workspace",
    "Tout marquer comme lu": "Mark all as read",
    "Menu principal": "Main menu",
    "Fermer le menu": "Close menu",
    "Ouvrir le menu": "Open menu",
    "Réduire ou afficher le menu": "Collapse or show menu",
    "Réduire / afficher le menu": "Collapse / show menu",
    "Langue": "Language",
    "Centre de support": "Support center",
    "Profil": "Profile",
    "Besoin d'aide ?": "Need help?",
    "Décrivez votre problème, nous nous en occupons.": "Describe your problem and we'll take care of it.",
    "Prenez en charge les demandes en attente d'un technicien.": "Take on requests waiting for a technician.",
    "File d'attente": "Queue",
    "Prendre en charge": "Take on",
    "Tout est à jour": "Everything is up to date",
    "Aucune réclamation n'attend de technicien pour le moment.": "No requests are waiting for a technician right now.",
    "Une réclamation prise en charge vous est exclusivement réservée.": "A request you take on is reserved for you.",
    "Suivez vos réclamations assignées et prenez en charge les nouvelles demandes.": "Track your assigned requests and take on new ones.",
    "Voir les disponibles": "View available",
    "Assignées": "Assigned",
    "Réclamations prises en charge": "Assigned requests",
    "Solution proposée à l'utilisateur": "Solution proposed to the user",
    "Ma note moyenne": "My average rating",
    "Derniers avis": "Recent feedback",
    "Commentaires laissés par les utilisateurs.": "Comments left by users.",
    "Aucun avis pour le moment": "No feedback yet",
    "Les avis apparaîtront après la clôture des réclamations.": "Feedback appears after requests are closed.",
    "Performance mensuelle": "Monthly performance",
    "Réclamations résolues, regroupées par mois et par année.": "Resolved requests grouped by month and year.",
    "Aucune réclamation résolue à afficher pour le moment.": "No resolved requests to display yet.",
    "Vos 5 dernières réclamations assignées.": "Your 5 most recent assigned requests.",
    "Aucune réclamation assignée": "No assigned requests",
    "Prenez en charge une demande disponible pour commencer.": "Take on an available request to get started.",
    "Vous ne voyez que vos propres réclamations": "You only see your own requests",
    "Nombre de réclamations résolues par mois": "Number of resolved requests per month",
    "Espace utilisateur": "User workspace",
    "Espace technicien": "Technician workspace",
    "Vue d'ensemble": "Overview",
    "Votre activité en un coup d'œil.": "Your activity at a glance.",
    "Taux de résolution": "Resolution rate",
    "File de travail": "Work queue",
    "Ce qui attend votre intervention.": "Waiting for your action.",
    "Santé de la plateforme": "Platform health",
    "Comptes et demandes en cours.": "Accounts and active requests.",
    "Taux de clôture": "Closure rate",
    "Détails de la demande": "Request details",
    "Informations fournies par l'utilisateur.": "Information provided by the user.",
    "Mise à jour": "Update",
    "Coordonnées de l'utilisateur concerné.": "Contact details of the user concerned.",
    "Changer le statut": "Change status",
    "Clôture": "Closure",
    "L'utilisateur doit approuver la solution avant la clôture.": "The user must approve the solution before closure.",
    "Historique des interventions réalisées sur cette réclamation.": "History of interventions on this request.",
    "Ajouter une action corrective": "Add a corrective action",
    "Décrivez l'intervention réalisée. Le statut passera automatiquement en cours de traitement.": "Describe the intervention performed. The status will automatically change to in progress.",
    "Ajouter l'action": "Add action",
    "Clôturer définitivement cette réclamation ?": "Permanently close this request?",
    "La clôture nécessite l'approbation de l'utilisateur": "Closing requires user approval",
    "Décrivez l'action réalisée…": "Describe the action performed…",
    "Gérez les demandes qui vous ont été assignées.": "Manage the requests assigned to you.",
    "Réclamations assignées": "Assigned requests",
    "Filtrer par statut": "Filter by status",
    "-- Tous les statuts --": "-- All statuses --",
    "Réinitialiser": "Reset",
    "Aucune demande ne correspond à ce filtre.": "No requests match this filter.",
    "Décrivez votre problème, un technicien prendra le relais.": "Describe your problem; a technician will take over.",
    "Tous les champs sont obligatoires.": "All fields are required.",
    "Envoyer la réclamation": "Submit request",
    "Un code de référence unique vous sera attribué automatiquement après l'envoi.": "A unique reference code will be assigned to you automatically after submission.",
    "Ex. : Imprimante hors service": "E.g.: Printer out of service",
    "Décrivez le problème en détail…": "Describe the problem in detail…",
    "Suivez vos réclamations et créez de nouvelles demandes.": "Track your requests and create new ones.",
    "Total": "Total",
    "Toutes vos réclamations": "All your requests",
    "Pas encore traitées": "Not yet processed",
    "Prises en charge": "In progress",
    "Solutions proposées": "Proposed solutions",
    "Répartition par statut": "Breakdown by status",
    "Vos réclamations, réparties par état d'avancement.": "Your requests, grouped by progress status.",
    "Vos données restent privées": "Your data stays private",
    "Répartition de vos réclamations par statut": "Breakdown of your requests by status",
    "Détails de votre réclamation.": "Details of your request.",
    "Date de création": "Creation date",
    "Prise en charge": "Assignment",
    "Technicien assigné et décision.": "Assigned technician and decision.",
    "Une solution a été proposée. Vous pouvez l'approuver ou la rejeter.": "A solution has been proposed. You can approve or reject it.",
    "Évaluation de l'intervention": "Intervention rating",
    "Votre avis aide l'équipe technique à s'améliorer.": "Your feedback helps the technical team improve.",
    "Cliquez sur une étoile pour attribuer votre note.": "Click a star to give your rating.",
    "Commentaire (facultatif)": "Comment (optional)",
    "Soumettre l'évaluation": "Submit rating",
    "Les interventions réalisées par l'équipe technique.": "Interventions performed by the technical team.",
    "Note sur 5 étoiles": "Rating out of 5 stars",
    "Décrivez votre expérience avec le technicien…": "Describe your experience with the technician…",
    "Modifier la Réclamation": "Edit Request",
    "Mettez à jour les informations de votre demande.": "Update the information for your request.",
    "Vous ne pouvez modifier qu'une réclamation pas encore traitée.": "You can only edit a request that has not yet been processed.",
    "Retrouvez toutes vos demandes et suivez leur avancement.": "Find all your requests and track their progress.",
    "Toutes mes réclamations": "All my requests",
    "Seules les réclamations « Pas encore traitée » peuvent être modifiées ou supprimées.": "Only “Not yet processed” requests can be edited or deleted.",
    "Voir les détails": "View details",
    "Email ou mot de passe incorrect.": "Incorrect email or password.",
    "Non défini": "Not set",
    "Le rôle sélectionné est invalide.": "The selected role is invalid.",
    "Vous ne pouvez pas supprimer votre propre compte administrateur.": "You cannot delete your own administrator account.",
    "Ce compte est lié à des réclamations ou à des actions correctives et ne peut pas être supprimé.": "This account is linked to requests or corrective actions and cannot be deleted.",
    "Le technicien sélectionné est invalide.": "The selected technician is invalid.",
    "L'affectation du technicien a été mise à jour.": "The technician assignment has been updated.",
    "Seules les réclamations résolues peuvent être approuvées ou rejetées.": "Only resolved requests can be approved or rejected.",
    "Fév": "Feb",
    "Avr": "Apr",
    "Mai": "May",
    "Juin": "Jun",
    "Juil": "Jul",
    "Août": "Aug",
    "Oct": "Oct",
    "Nov": "Nov",
    "Déc": "Dec",
    "Cette réclamation n'est plus disponible.": "This request is no longer available.",
    "Seules les réclamations pas encore traitées peuvent être prises en charge.": "Only requests not yet processed can be taken on.",
    "L'action corrective a été enregistrée.": "The corrective action has been recorded.",
    "Ce statut ne peut pas être défini par un technicien.": "This status cannot be set by a technician.",
    "La clôture n'est possible que si l'utilisateur a approuvé la solution.": "Closing is only possible if the user has approved the solution.",
    "Veuillez sélectionner une note entre 1 et 5 étoiles.": "Please select a rating between 1 and 5 stars.",
    "Vous ne pouvez évaluer qu'une réclamation clôturée.": "You can only rate a closed request.",
    "Cette réclamation a déjà été évaluée.": "This request has already been rated.",
    "Merci, votre évaluation a été enregistrée.": "Thank you, your rating has been recorded.",
    "Vous ne pouvez statuer que sur une réclamation résolue.": "You can only decide on a resolved request.",
    "Le type d'action est requis.": "Action type is required.",
    "Le type d'action ne peut pas dépasser 100 caractères.": "Action type cannot exceed 100 characters.",
    "Le nom complet ne peut pas dépasser 100 caractères.": "Full name cannot exceed 100 characters.",
    "Le rôle est requis.": "Role is required.",
    "Mot de passe": "Password",
    "La confirmation est requise.": "Confirmation is required.",
    "Les mots de passe ne correspondent pas.": "Passwords do not match.",
    "Confirmer le mot de passe": "Confirm password",
    "HelpDesk — Rapport des réclamations": "HelpDesk — Request report",
    "Rapport des réclamations": "Request report",
    "pas encore traitée": "not yet processed",
    "à traiter": "to process",
    "en cours de traitement": "in progress",
    "en cours": "in progress",
    "résolue": "resolved",
    "approuvée": "approved",
    "pas de solution": "no solution",
    "clôturée": "closed",
    "désapprouvée": "rejected",
    "rejetée": "rejected",
    "Mis à jour": "Updated",
    "mise à jour.": "updated.",
    "Tableau de données": "Data table",
    "— tableau": "— table",
    "Êtes-vous sûr ?": "Are you sure?",
    "Confirmer l'action": "Confirm action",
    "Oui, continuer": "Yes, continue",
    "Masquer le mot de passe": "Hide password",
    "Aucune notification.": "No notifications.",
    "Notifications indisponibles.": "Notifications unavailable.",
    "HelpDesk - Plateforme de gestion des réclamations et du support technique.": "HelpDesk - Request management and technical support platform.",
    "Qui peut créer une réclamation ?": "Who can create a request?",
    "Les utilisateurs inscrits déposent une demande depuis leur espace. Les techniciens et les administrateurs disposent de vues adaptées à leur rôle.": "Registered users submit a request from their workspace. Technicians and administrators have views tailored to their role.",
    "Comment savoir où en est une demande ?": "How can I check the status of a request?",
    "Le statut est visible dans le tableau de bord et dans la liste des réclamations. Chaque changement est conservé dans l'historique de la demande.": "The status is visible on the dashboard and in the request list. Every change is kept in the request history.",
    "Les techniciens reçoivent-ils les nouvelles demandes ?": "Do technicians receive new requests?",
    "Oui. Une notification est envoyée dès qu'une réclamation est créée ou change de statut, afin que la personne concernée puisse intervenir.": "Yes. A notification is sent as soon as a request is created or changes status, so the person concerned can step in.",
    "Peut-on retrouver une demande ancienne ?": "Can old requests be found?",
    "Chaque réclamation reste consultable avec son historique, son type et l'action corrective enregistrée lors de la clôture.": "Every request remains available with its history, type and corrective action recorded at closure.",
    "Faut-il installer un logiciel ?": "Does any software need to be installed?",
    "Non. HelpDesk s'utilise depuis un navigateur, sans installation sur le poste de travail.": "No. HelpDesk runs in a browser, with nothing to install on the workstation.",
    "Comment les rôles sont-ils organisés ?": "How are roles organized?",
    "Trois rôles coexistent : utilisateur, technicien et administrateur. Chacun accède aux écrans utiles à son travail.": "There are three roles: user, technician and administrator. Each has access to the screens useful for their work.",
    "Date": "Date",
    "Type": "Type",
    "Dashboard": "Dashboard",
    "User": "User",
    "Admin": "Admin",
    "Details": "Details",
    "Notification": "Notification",
    "Notification request failed.": "Notification request failed.",
    "Could not load notifications.": "Could not load notifications.",
    "Autre": "Other",
    "Description": "Description",
    "Code": "Code",
    "Objet": "Subject",
    "S'inscrire": "Sign up",
    "Approuver": "Approve",
    "Rejeter": "Reject",
    "Disponibles": "Available",
    "Configuration": "Configuration",
    "Remplacement": "Replacement",
    "Communication": "Communication",
    "Identifiant": "Identifier",
    "Assigner": "Assign",
    "Techniciens": "Technicians",
    "Ouvertes": "Open",
    "Nouvelles": "New",
    "Suivez": "Track",
    "Gestion": "Management",
    "sur": "on",
    "Administration": "Administration",
    "Compte utilisateur": "User account",
    "Connexion": "Sign in",
    "Connexion en cours…": "Signing in…",
    "Connexion terminée": "Signed in",
    "Voir HelpDesk sur GitHub": "View HelpDesk on GitHub",
    "Voir le projet sur GitHub": "View the project on GitHub",
    "Voir le projet": "View the project",
    "Sur GitHub": "On GitHub",
    "Inscription": "Registration",
    "Navigation": "Navigation",
    "Compte": "Account",
    "Demandeur": "Requester",
    "Filtrer": "Filter",
    "Ouvrir": "Open",
    "Réclamations récentes de l'utilisateur": "Recent requests from the user",
    "Réclamations récentes du technicien": "Recent requests from the technician",
    "Réclamations récentes de la plateforme": "Recent platform requests",
    "Utilisateurs récents de la plateforme": "Recent platform users",
    "Le parcours d'une demande, d'un bout à l'autre": "The path of a request, end to end",
    "Du signalement à la clôture, chaque étape reste visible. Une solution proposée n'est close qu'après l'accord du demandeur.": "From report to closure, every step stays visible. A proposed solution is closed only after the requester agrees.",
    "Gestion des réclamations": "Request management",
    "Une demande déposée,": "A request submitted,",
    "un technicien assigné,": "a technician assigned,",
    "une solution proposée,": "a solution proposed,",
    "une approbation requise.": "approval required.",
    "La clôture attend l'accord du demandeur.": "Closure waits for the requester's approval.",
    "Action corrective": "Corrective action",
    "À approuver": "Awaiting approval",
    "Rejouer la démonstration": "Replay the demo",
    "Politique de confidentialité": "Privacy policy",
    "Comment HelpDesk traite et protège vos données.": "How HelpDesk handles and protects your data.",
    "Cette page doit détailler la politique de confidentialité du site : données collectées, finalités, durée de conservation et droits des utilisateurs.": "This page should detail the site's privacy policy: data collected, purposes, retention periods and user rights.",
    "Pour toute question, contactez l'administrateur de votre organisation.": "For any questions, contact your organization's administrator.",
    "Votre compte n'a pas accès à cette ressource.": "Your account does not have access to this resource.",
    "Espace restreint": "Restricted area",
    "Les champs principaux sont obligatoires ; les pièces jointes sont facultatives.": "Main fields are required; attachments are optional.",
    "Captures d'écran et journaux": "Screenshots and logs",
    "Ajoutez une image ou collez des journaux pour aider le technicien.": "Add an image or paste logs to help the technician.",
    "Facultatif": "Optional",
    "Capture d'écran (facultative)": "Screenshot (optional)",
    "Capture d'écran": "Screenshot",
    "Capture d'écran jointe à la demande": "Screenshot attached to the request",
    "Journaux (facultatif)": "Logs (optional)",
    "Journaux": "Logs",
    "Collez ici les messages d'erreur ou les journaux…": "Paste error messages or logs here…",
    "PNG, JPG, WEBP ou GIF · 5 Mo maximum": "PNG, JPG, WEBP or GIF · 5 MB max",
    "Retirer la capture": "Remove screenshot",
    "Ouvrir l'image": "Open image",
    "Pièces jointes et journaux": "Attachments and logs",
    "Éléments fournis lors du dépôt.": "Items provided when the request was submitted.",
    "Demande envoyée": "Request submitted",
    "Les journaux ne peuvent pas dépasser 8000 caractères.": "Logs cannot exceed 8000 characters.",
    "La capture d'écran ne doit pas dépasser 5 Mo.": "The screenshot must not exceed 5 MB.",
    "La capture d'écran doit être une image PNG, JPG, WEBP ou GIF.": "The screenshot must be a PNG, JPG, WEBP or GIF image."
};

    // Dashboard counters and chart tooltips interpolate values into French
    // copy, so exact dictionary keys cannot cover them.
    var PATTERNS = [
        { re: /^©\s*(\d{4})\s+HelpDesk\.\s+Tous droits réservés\.$/, to: "© $1 HelpDesk. All rights reserved." },
        { re: /^(\d+)\s+sur\s+(\d+)\s+réclamation\(s\)\s+assignée\(s\)$/, to: "$1 of $2 assigned requests" },
        { re: /^(\d+)\s+sur\s+(\d+)\s+réclamation\(s\)$/, to: "$1 of $2 requests" },
        { re: /^(\d+)\s+au total$/, to: "$1 TOTAL" },
        { re: /^(\d+)\s+évaluation\(s\)\s+reçue\(s\)$/, to: "$1 rating(s) received" },
        { re: /^(\d+)\s+résolue\(s\)$/, to: "$1 resolved" },
        { re: /^(.+):\s*(\d+)\s+réclamation\(s\)$/, to: "$1: $2 requests" },
        { re: /^(\d+)\s+réclamation\(s\)\s+résolue\(s\)$/, to: "$1 resolved requests" },
        { re: /^Taux de résolution\s*:\s*(\d+)\s*%$/, to: "Resolution rate: $1%" },
        { re: /^Taux de clôture\s*:\s*(\d+)\s*%$/, to: "Closure rate: $1%" },
        { re: /^L'utilisateur (.+) a été mis à jour\. Votre session utilise maintenant votre nouveau rôle\.$/, to: "User $1 has been updated. Your session now uses your new role." },
        { re: /^L'utilisateur (.+) a été mis à jour\. L'utilisateur devra se reconnecter pour utiliser son nouveau rôle\.$/, to: "User $1 has been updated. The user will need to sign in again to use their new role." },
        { re: /^L'utilisateur (.+) a été mis à jour\.$/, to: "User $1 has been updated." },
        { re: /^Bonjour,\s*(.+)$/, to: "Hello, $1" }
    ];

    var ATTRS = ["placeholder", "title", "aria-label", "alt", "data-confirm", "content"];
    var originalText = new WeakMap();
    var originalAttrs = new WeakMap();
    var suppressed = new WeakSet();
    var applying = false;
    var lang = "fr";
    var theme = "dark";

    function readStored(key, fallback) {
        try {
            return window.localStorage.getItem(key) || fallback;
        } catch (error) {
            return fallback;
        }
    }

    function store(key, value) {
        try {
            window.localStorage.setItem(key, value);
        } catch (error) {
            // Storage can be disabled; the current page still updates.
        }
    }

    function normalize(value) {
        return String(value || "").replace(/\s+/g, " ").trim();
    }

    function lookup(text) {
        var key = normalize(text);
        return DICT[key] || DICT[String(text).trim()] || "";
    }

    function translate(text) {
        if (lang !== "en") {
            return text;
        }

        var direct = lookup(text);
        if (direct) {
            return direct;
        }

        var value = String(text);
        for (var index = 0; index < PATTERNS.length; index += 1) {
            if (PATTERNS[index].re.test(value)) {
                return value.replace(PATTERNS[index].re, PATTERNS[index].to);
            }
        }

        // Razor titles are rendered as "<page title> - HelpDesk".
        var titleSuffix = " - HelpDesk";
        if (value.slice(-titleSuffix.length) === titleSuffix) {
            var pageTitle = lookup(value.slice(0, -titleSuffix.length));
            if (pageTitle) {
                return pageTitle + titleSuffix;
            }
        }

        return text;
    }

    function setNodeValue(node, value) {
        if (node.nodeValue === value) {
            return;
        }
        suppressed.add(node);
        node.nodeValue = value;
    }

    function setAttribute(element, name, value) {
        if (element.getAttribute(name) === value) {
            return;
        }
        suppressed.add(element);
        element.setAttribute(name, value);
    }

    function rememberText(node) {
        if (!originalText.has(node)) {
            originalText.set(node, node.nodeValue);
        }
    }

    function rememberAttribute(element, name) {
        var values = originalAttrs.get(element);
        if (!values) {
            values = {};
            originalAttrs.set(element, values);
        }
        if (!(name in values)) {
            values[name] = element.getAttribute(name);
        }
    }

    function applyText(node) {
        if (node.nodeType !== 3 || !node.nodeValue || !node.nodeValue.trim()) {
            return;
        }

        var parent = node.parentElement;
        if (parent && parent.closest("script, style, code, pre, [data-i18n-skip]")) {
            return;
        }

        rememberText(node);
        var original = originalText.get(node);
        var parts = original.match(/^(\s*)([\s\S]*?)(\s*)$/);
        if (!parts) {
            return;
        }

        setNodeValue(node, parts[1] + translate(parts[2]) + parts[3]);
    }

    function applyAttributes(element) {
        if (element.closest && element.closest("script, style, [data-i18n-skip]")) {
            return;
        }

        ATTRS.forEach(function (name) {
            if (!element.hasAttribute || !element.hasAttribute(name)) {
                return;
            }
            rememberAttribute(element, name);
            var original = originalAttrs.get(element)[name];
            if (original === null || original === undefined) {
                return;
            }
            setAttribute(element, name, translate(original));
        });

        if (element instanceof HTMLInputElement
            && ["submit", "button", "reset"].indexOf(element.type) !== -1
            && element.hasAttribute("value")) {
            rememberAttribute(element, "value");
            var value = originalAttrs.get(element).value;
            if (value) {
                setAttribute(element, "value", translate(value));
            }
        }
    }

    function collect(root) {
        var nodes = [];

        if (root.nodeType === 3) {
            nodes.push(root);
            return nodes;
        }

        if (root.nodeType !== 1 && root.nodeType !== 9) {
            return nodes;
        }

        if (root.nodeType === 1) {
            nodes.push(root);
        }

        Array.prototype.forEach.call(root.querySelectorAll("*"), function (element) {
            nodes.push(element);
            Array.prototype.forEach.call(element.childNodes, function (child) {
                if (child.nodeType === 3) {
                    nodes.push(child);
                }
            });
        });

        return nodes;
    }

    function applyTo(root) {
        if (applying) {
            return;
        }
        applying = true;
        collect(root).forEach(function (node) {
            if (node.nodeType === 3) {
                applyText(node);
            } else {
                applyAttributes(node);
            }
        });
        applying = false;
    }

    var observer = new MutationObserver(function (mutations) {
        if (applying) {
            return;
        }

        var targets = [];
        mutations.forEach(function (mutation) {
            if (suppressed.has(mutation.target)) {
                suppressed.delete(mutation.target);
                return;
            }

            if (mutation.type === "childList") {
                Array.prototype.forEach.call(mutation.addedNodes, function (node) {
                    targets.push(node);
                });
            } else {
                targets.push(mutation.target);
            }
        });

        if (!targets.length) {
            return;
        }

        window.queueMicrotask(function () {
            targets.forEach(applyTo);
        });
    });

    function updatePressed(selector, attribute, value) {
        Array.prototype.forEach.call(document.querySelectorAll(selector), function (button) {
            button.setAttribute("aria-pressed", String(button.getAttribute(attribute) === value));
        });
    }

    function updateThemeColor() {
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
            setAttribute(meta, "content", "#0f1115");
        }
    }

    function setTheme() {
        theme = "dark";
        document.documentElement.setAttribute("data-theme", theme);
        document.documentElement.setAttribute("data-bs-theme", theme);
        document.documentElement.style.colorScheme = "dark";
        updateThemeColor();
        try {
            window.localStorage.removeItem("hdTheme");
        } catch (error) {
            // Storage can be disabled; dark remains the only appearance.
        }
        // Auth surfaces settle together after the tokens settle; listeners can
        // read the fixed palette synchronously, before the next paint.
        document.dispatchEvent(new CustomEvent("hd:themechange", { detail: { theme: theme } }));
    }

    function setLang(value, persist) {
        lang = value === "en" ? "en" : "fr";
        document.documentElement.setAttribute("lang", lang);
        document.documentElement.setAttribute("data-lang", lang);
        updatePressed("[data-lang-value]", "data-lang-value", lang);
        applyTo(document);
        if (persist) {
            store("hdLang", lang);
        }
        document.dispatchEvent(new CustomEvent("hd:languagechange", { detail: { lang: lang } }));
    }

    function bindControls() {
        Array.prototype.forEach.call(document.querySelectorAll("[data-lang-value]"), function (button) {
            button.addEventListener("click", function () {
                setLang(button.getAttribute("data-lang-value"), true);
            });
        });
    }

    function init() {
        lang = readStored("hdLang", document.documentElement.getAttribute("lang") || "fr");
        lang = lang === "en" ? "en" : "fr";

        setTheme();
        setLang(lang, false);
        bindControls();

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ATTRS
        });
    }

    window.HDI18n = {
        t: function (text) {
            return translate(text);
        },
        setLang: function (value) {
            setLang(value, true);
        },
        setTheme: function () {
            setTheme();
        },
        lang: function () {
            return lang;
        }
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }
})();
