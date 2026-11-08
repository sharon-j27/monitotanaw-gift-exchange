# My system: MonitoTanaw: Gift Exchange Draw

**Developer:** Sharon Joy Jacinto (BSIT-3C)

### The problem in my own words

Organizing a gift exchange can be difficult when there are many participants. Manually assigning gift partners can lead to mistakes, repeated names, or someone getting assigned to themselves. MonitoTanaw will make the process easier by automatically assigning a gift recipient to each participant and keeping the results organized and private.

### Roles

| Role | What they can do |
|---|---|
| Organizer / Admin | Manage participants, start the gift exchange draw, and manage system settings. |
| Participant | View their assigned gift recipient using their personal access code. |

### Resources (my database tables)

| Resource | Fields |
|---|---|
| Participants | id, name, email, access_code |
| Assignments | id, giver_id, receiver_id |
| Settings | id, exchange_title, exchange_date |

### Key feature

The system automatically generates gift assignments so that every participant receives a different person to give a gift to. PHP must check the assignments before saving them to the database to prevent a participant from being assigned to themselves or having duplicate recipients.

### Rules (who can do what)

- Only the organizer or admin can add, edit, or remove participants.
- Only the organizer or admin can start and manage the gift exchange draw.
- Participants can only view their own assigned gift recipient.
- A participant cannot be assigned to themselves.
- Each participant must have only one assigned gift recipient.