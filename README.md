# My system: MonitoTanaw: Gift Exchange Draw

**Developer:** Sharon Joy Jacinto (BSIT-3C)

### The problem in my own words

Offices and classes in Bagong Tanaw experience difficulties organizing their annual Monito-Monita because drawing names manually can result in someone picking their own name. Participants also have difficulty keeping track of their wish lists because they are usually shared through group chats. MonitoTanaw will make the gift exchange easier by automatically assigning recipients and providing a private space for participants to manage their wish lists.

### Roles

| Role | What they can do |
|---|---|
| Organizer | Create and manage groups, set the budget and exchange date, add participants, and lock the group to start the random draw. |
| Participant | Log in, view their group, manage their own wish list, see their assigned recipient, and view their recipient's wish list. |

### Resources (my database tables)

| Resource | Fields |
|---|---|
| Groups (table `gift_groups`) | id, group_name, budget, exchange_date, status, organizer_id |
| Participants | id, group_id, user_id, first_name, last_name, email |
| Wish Lists | id, participant_id, item_name, description, preferred_color, estimated_price |
| Users | id, username, name, email, password_hash, role |
| Draws | id, group_id, giver_id, receiver_id, created_at |

### Key feature

The system will randomly assign a gift recipient to every participant without allowing anyone to receive their own name. PHP will check and enforce this rule on the server to prevent users from changing their assignments or running the draw more than once.

### Rules (who can do what)

- Only organizers can create and manage their groups and participants.
- Only organizers can lock a group and start the random draw.
- The random draw can only happen once for each group, and needs at least 2 participants.
- Once a group is locked, it cannot be edited and participants cannot be added or removed.
- Organizers cannot see which participant drew whom.
- Organizers cannot see participants' wish lists.
- Participants can only manage their own wish lists.
- Participants can only see their assigned recipient and that recipient's wish list.
- Users must log in before accessing protected pages and API endpoints.
- PHP must check user roles and permissions to protect private information.