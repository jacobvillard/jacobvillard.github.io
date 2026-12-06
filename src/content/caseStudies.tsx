import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CodeBlock } from "@/components/content/CodeBlock";
import { Callout, Figure } from "@/components/content/Figure";
import { YouTrackStats } from "@/components/stats/YouTrackStats";

/**
 * Long-form case study content, keyed by project slug. Facts come from the
 * public repositories, the original write-ups and the project briefs;
 * code excerpts are copied from the linked source files (lightly trimmed,
 * marked with "…"). Anything not evidenced is left out rather than guessed.
 */
export interface CaseSection {
  id: string;
  title: string;
  body: ReactNode;
}

const gh = (repo: string, path: string, branch = "main") => `https://github.com/jacobvillard/${repo}/blob/${branch}/${path}`;

export const caseStudies: Record<string, CaseSection[]> = {
  "fallen-vestige": [
    {
      id: "overview",
      title: "Overview",
      body: (
        <>
          <p>
            Fallen Vestige is an open-world survival game built in Unity 6 by a five-person team for my final-year group project at the
            University of Salford, under the studio name Scopeium Studios, and released on Steam. I was the lead game programmer and also
            ran the project's planning on a six-month schedule.
          </p>
          <p>
            This was a released university project, not commercial employment. What it taught me was what happens to a codebase when several
            people build on it at once under a deadline, and how to keep its architecture intact while that happens.
          </p>
        </>
      ),
    },
    {
      id: "responsibilities",
      title: "My responsibilities",
      body: (
        <ul>
          <li>
            Enemy AI built on a state machine (idle, patrol, chase, search, attack, escape, scan and a stalker-specific linger behaviour).
          </li>
          <li>
            Player controller, weapons, combat feedback (a global hitmarker system, blood VFX, local enemy sound logic) and sound priority
            to prevent overlapping cues.
          </li>
          <li>A new inventory built on the command pattern, with UI rework, tooltips and keybinding support.</li>
          <li>A rebuilt, component-based save/load system (JSON).</li>
          <li>Scene optimisation: 20M+ triangle scenes brought to 100+ FPS.</li>
          <li>Project management in YouTrack and version control in Plastic SCM, with over 200 commits from me.</li>
        </ul>
      ),
    },
    {
      id: "save-system",
      title: "Architecture: a save system that scales with the game",
      body: (
        <>
          <p>
            The original save solution was tightly coupled: a central script needed to know about every object it saved. Every new feature
            made it more fragile. I replaced it with save <em>components</em>. Any object that needs persisting gets a component that
            inherits from <code>BaseSaveComponent</code>, owns a stable unique ID, and subscribes itself to the save manager's{" "}
            <code>Save</code> event. The manager serialises the collected scene state with <code>JsonUtility</code>, and the file layer
            encrypts it before writing.
          </p>
          <CodeBlock
            language="csharp"
            file="BaseSaveComponent.cs"
            href={gh("FallenVestigeScripts", "SaveSystem/NewSaveScripts/SaveComponents/BaseSaveComponent.cs")}
            code={`public class BaseSaveComponent : MonoBehaviour, ISaveable, ILoadable
{
    [SerializeField] private string _id;

    /// The unique save ID of the object
    public string ID { get => _id; private set => _id = value; }

    /// Do not hide this awake method
    protected void Awake() {
        SaveManager.Save += SaveDataAboutMyself;
    }

    private void UpdateGuid(bool force)
    {
#if UNITY_EDITOR
        // If a prefab and the ID is the same as the prefab source, regenerate the ID
        var shouldRegenerateID = false;
        if (UnityEditor.PrefabUtility.IsPartOfPrefabInstance(this))
        {
            var prefabSource = (UnityEditor.PrefabUtility
                .GetCorrespondingObjectFromSource(this) as BaseSaveComponent);
            shouldRegenerateID = shouldRegenerateID || prefabSource.ID == _id;
        }
        // …
#endif
    }
}`}
            caption="Each saveable object registers itself, so the save manager never needs a list of object types. The editor-only check catches a subtle bug: prefab instances inheriting their source prefab's ID, which would make two objects overwrite each other's save data."
          />
          <Callout label="Design decision">
            Open/closed in practice: adding a new saveable system (weather, day/night cycle, key-card readers, the skill tree) means writing
            one new component. Nothing existing has to change. The repository has over twenty of these components, which is the evidence
            that the pattern held up.
          </Callout>
        </>
      ),
    },
    {
      id: "inventory",
      title: "Inventory: the command pattern",
      body: (
        <>
          <p>
            Inventory actions (add, drop, move, holster, select, toggle the menu) are encapsulated as command objects implementing a shared{" "}
            <code>ICommand</code> interface and executed through an invoker. UI buttons, keybinds and gameplay code all issue the same
            commands, so behaviour stays consistent no matter where an action comes from, and each action can be tested on its own.
          </p>
          <CodeBlock
            language="csharp"
            file="AddItemCmd.cs"
            href={gh("FallenVestigeScripts", "Inventory/Commands/AddItemCmd.cs")}
            code={`public class AddItemCommand : ICommand
{
    private InventoryManager _inventoryManager;
    private Item _item;
    private int _quantity;
    private int _index;

    public AddItemCommand(InventoryManager inventoryManager, Item item, int quantity, int index) {
        _inventoryManager = inventoryManager;
        _item = item;
        _quantity = quantity;
        _index = index;
    }

    /// Returns the success of adding the item(s)
    public bool Execute()
    {
        return AddItemToInventory(_item, _quantity, _index);
    }
    // …
}`}
          />
        </>
      ),
    },
    {
      id: "performance",
      title: "Performance: 20M+ triangles at 100+ FPS",
      body: (
        <>
          <p>
            Open-world scenes reached over twenty million triangles. Working from the Unity Profiler rather than guesses, we brought them to
            over 100 FPS on our test hardware. The main levers were LOD groups, occlusion baking and terrain optimisation. CPU cost was cut
            too: enemies far from the player don't need to think every frame.
          </p>
          <CodeBlock
            language="csharp"
            file="StateMachineDisabler.cs"
            href={gh("FallenVestigeScripts", "OptimisationTools/StateMachineDisabler.cs")}
            code={`/// Disable the ESM when the player is far away
public class StateMachineDisabler : MonoBehaviour
{
    [SerializeField] private float disableDistance = 100f;
    [SerializeField] private float checkInterval = 2f;
    private float _sqrDisableDistance;

    private void Start()
    {
        // …
        _sqrDisableDistance = disableDistance * disableDistance;
        InvokeRepeating(nameof(CheckDistance), 0f, checkInterval);
    }

    private void CheckDistance()
    {
        var sqrDist = (_myTransform.position - _playerTransform.position).sqrMagnitude;
        var shouldBeEnabled = sqrDist < _sqrDisableDistance;

        if (_enemyStateMachine.enabled != shouldBeEnabled)
            _enemyStateMachine.enabled = shouldBeEnabled;
    }
}`}
            caption="Two cheap habits: compare squared distances (no square root), and check every two seconds instead of every frame. Distant enemies cost nothing until the player approaches."
          />
        </>
      ),
    },
    {
      id: "process",
      title: "Process and collaboration",
      body: (
        <>
          <p>
            I planned and tracked the work in{" "}
            <a href="https://fygp.youtrack.cloud/issues" target="_blank" rel="noopener noreferrer">
              YouTrack
            </a>{" "}
            with Agile sprints, and we used Plastic SCM for version control. When collaboration stalled, the board kept progress visible and
            priorities explicit. I also led a UI "house style", starting with the keybinds menu and carrying it through pause, save and
            skill-tree screens, built around a diegetic wristwatch interface.
          </p>
          <YouTrackStats />
          <p>
            What I'd do differently: the enemy state machine grew into one large class with a switch over states. Today I would split each
            state into its own class (the state pattern) so behaviours can be tested and extended independently, the same way the save
            system was.
          </p>
        </>
      ),
    },
  ],

  "hierarchical-astar": [
    {
      id: "overview",
      title: "Overview",
      body: (
        <>
          <p>
            For Advanced Games Engine Programming (2024) I built A* pathfinding in Unity and C# from scratch, then extended it into
            hierarchical A*. The result was a round-based hide-and-seek game where enemies navigate a grid map, plus an editor-integrated
            level tool for building and debugging the navigation grid.
          </p>
          <p>
            It's the project that most directly shows my algorithmic side, which is why its algorithm also runs this website: the boot
            screen, every loading indicator and the <Link to="/lab/pathfinding">interactive pathfinding lab</Link> all use a TypeScript port
            of the same ideas.
          </p>
        </>
      ),
    },
    {
      id: "astar",
      title: "A* on a node grid",
      body: (
        <>
          <p>
            The level is a grid of nodes. Each walkable node stores three costs: <strong>G</strong>, the cost of the best known route from
            the start; <strong>H</strong>, a heuristic estimate of the remaining distance (Manhattan distance, since agents move in four
            directions); and <strong>F = G + H</strong>. A* repeatedly expands the open node with the lowest F, which means it explores
            towards the goal first while still guaranteeing the shortest path, provided the heuristic never overestimates.
          </p>
          <Figure
            src="/images/GridCosts.webp"
            alt="Grid nodes annotated with G, H and F costs"
            caption="Each node's G, H and F costs from the original write-up."
          />
          <Figure
            src="/images/GridNav.webp"
            alt="A computed path across the node grid avoiding obstacles"
            caption="The final path around obstacles."
          />
        </>
      ),
    },
    {
      id: "hierarchy",
      title: "Going hierarchical",
      body: (
        <>
          <p>
            Plain A* scales with the number of nodes it may have to search. On larger maps with many agents that becomes the frame budget.
            The hierarchical version splits the map into <strong>clusters</strong>, finds a route between clusters first (a much smaller
            graph), then plans the detailed node path only within the current and next cluster.
          </p>
          <CodeBlock
            language="csharp"
            file="AgentNav.cs"
            href={gh("Astar", "Assets/Scripts/Agent/AgentNav.cs")}
            code={`/// Returns a cluster path using a* pathfinding
private List<Cluster> CalculateClusterPath(Cluster startCluster, Cluster endCluster) {
    var openClusters = new List<Cluster> { startCluster };
    var closedClusters = new HashSet<Cluster>();
    // …
    startCluster.GCost = 0;
    startCluster.FCost = GetClusterManhattanDistance(startCluster, endCluster);

    while (openClusters.Count > 0) {
        var currentCluster = openClusters.OrderBy(c => c.FCost).First();
        if (currentCluster == endCluster) {
            isCalculatingClusterPath = false;
            return RetraceClusterPath(currentCluster);
        }
        openClusters.Remove(currentCluster);
        closedClusters.Add(currentCluster);

        foreach (var neighbor in GetNeighbouringClusters(currentCluster)) {
            if (closedClusters.Contains(neighbor)) continue;
            var tentativeGScore = currentCluster.GCost + GetClusterManhattanDistance(currentCluster, neighbor);
            if (!(tentativeGScore < neighbor.GCost)) continue;
            neighbor.Parent = currentCluster;
            neighbor.GCost = tentativeGScore;
            neighbor.FCost = neighbor.GCost + GetClusterManhattanDistance(neighbor, endCluster);
            if (!openClusters.Contains(neighbor)) openClusters.Add(neighbor);
        }
    }
    return null; // Return null if no path is found
}`}
            caption="The abstract layer is the same algorithm on a coarser graph. Clusters are only neighbours if their borders share a walkable entrance."
          />
          <Figure
            src="/images/HPA.webp"
            alt="Diagram of hierarchical pathfinding with clusters"
            caption="Cluster-level route first, then node-level paths inside each cluster."
          />
        </>
      ),
    },
    {
      id: "frame-budget",
      title: "Protecting the frame budget",
      body: (
        <>
          <p>
            Node-level searches run in a coroutine that yields every <code>iterationsPerFrame</code> iterations (100 by default). A long
            search is spread across several frames instead of causing a spike. For a game this is the important property: a slightly later
            path is invisible to the player, but a dropped frame isn't.
          </p>
          <Callout label="What I'd improve (and did, in the browser port)">
            The C# version selects the next node with a linear scan of the open list, which is O(n) per step. The TypeScript port on this
            site uses a binary heap (O(log n)) with lazy deletion. It is covered by unit tests that compare its path lengths against
            breadth-first search on 200 random grids.
          </Callout>
        </>
      ),
    },
    {
      id: "tooling",
      title: "Editor tooling",
      body: (
        <>
          <p>
            I built custom Unity editor tools (<code>LevelEditor</code>, <code>AgentNavEditor</code>) to generate, visualise and debug the
            navigation grid from the inspector, so I could see clusters, entrances and paths directly in the Scene view instead of reading
            logs.
          </p>
          <Figure
            src="/images/GridSetUp.webp"
            alt="Grid generation in the Unity editor"
            caption="Generating the walkable grid in the editor."
          />
        </>
      ),
    },
    {
      id: "lab",
      title: "Try it: the browser adaptation",
      body: (
        <>
          <p>
            The <Link to="/lab/pathfinding">pathfinding lab</Link> is a TypeScript adaptation written for this site. It is not the original
            C# code. You can draw walls, move the start and goal, and compare flat A* with the hierarchical version on the same map. The
            node counts and timings it shows are measured live in your browser.
          </p>
        </>
      ),
    },
  ],

  gobsmacked: [
    {
      id: "overview",
      title: "Overview",
      body: (
        <>
          <p>
            Gobsmacked! is a multiplayer party game starring physics-based goblins. Players join a central lobby and launch into mini-games.
            It was the final project of the Skills City / IN4 Group Unreal Developer Bootcamp (March to April 2025), built in Unreal Engine
            5 with C++ and Blueprints by a team of six. I was team lead and lead programmer.
          </p>
        </>
      ),
    },
    {
      id: "role",
      title: "Leading a team of six",
      body: (
        <ul>
          <li>Planned and ran Agile sprints, with regular playtesting sessions feeding the next sprint's priorities.</li>
          <li>Coordinated the technical assessments alongside sprints and playtests, and owned technical direction.</li>
          <li>Developed gameplay systems in C++ and Blueprints around the shared physics-driven goblin character.</li>
          <li>Presented the final game to an industry panel at the end of the bootcamp.</li>
        </ul>
      ),
    },
    {
      id: "networking",
      title: "Online sessions with Epic Online Services",
      body: (
        <>
          <p>
            Multiplayer runs through a custom game instance that wraps Epic Online Services: login, session creation, discovery and
            teardown. The C++ layer handles the asynchronous online-subsystem callbacks and exposes simple <code>BlueprintCallable</code>{" "}
            functions, so the lobby flow could be built in Blueprints without touching networking code.
          </p>
          <CodeBlock
            language="cpp"
            file="EOS_GameInstance.h"
            href={gh("RoomOne", "Source/RoomOne/Public/EOS_GameInstance.h", "Master")}
            code={`UFUNCTION(BlueprintCallable, Category = "EOS")
void Login(bool dev);
void OnLoginComplete(int32 LocalUserNum, bool bWasSuccessful, const FUniqueNetId& UserId, const FString& Error);

UFUNCTION(BlueprintCallable, Category = "EOS")
void CreateSession();
void OnCreateSessionComplete(FName Name, bool bArg);

UFUNCTION(BlueprintCallable, Category = "EOS")
void DestroySession();`}
            caption="The split between C++ and Blueprints: C++ owns the asynchronous subsystem work, and Blueprints get one clear call per action."
          />
        </>
      ),
    },
  ],

  "potion-shop": [
    {
      id: "overview",
      title: "Overview",
      body: (
        <>
          <p>
            Potion Shop is an independent first-person cosy alchemy game I've been building in Unity 6 (URP) since September 2026. The loop
            is gathering and processing ingredients, brewing potions and completing the Potiondex. It's in active development. Customers,
            shelf stocking and narrative are planned systems, not finished ones.
          </p>
        </>
      ),
    },
    {
      id: "interaction",
      title: "Interaction through capability interfaces",
      body: (
        <>
          <p>
            Stations range from a sink and a drying box to an oven with a timing skill check, a mortar, an essence extractor and a cauldron.
            The player shouldn't know about any of them. <code>PlayerInteraction</code> raycasts and routes input to small capability
            interfaces. Anything that can be interacted with implements <code>IInteractable</code>, anything usable implements{" "}
            <code>IUseable</code>, and the staff has its own <code>IStaffable</code>.
          </p>
          <CodeBlock
            language="csharp"
            file="IInteractable.cs · IUseable.cs"
            href={gh("PotionShop", "Assets/Scripts/Interaction/IInteractable.cs")}
            code={`public interface IInteractable
{
    void Interact();
}

public interface IUseable
{
    void Use();
}`}
            caption="Interface segregation: a door only implements Interact; a held tool implements Use. Adding a station never touches the player code."
          />
        </>
      ),
    },
    {
      id: "pipeline",
      title: "The ingredient pipeline",
      body: (
        <>
          <p>
            Ingredients carry their type and processing state, so the same petal can be fresh, dried or crushed into dust, and each state is
            a different ingredient ID. Three rose petals crushed at the mortar produce one dose of Rose Dust (
            <code>ingredient:rose:dust</code>). At the cauldron, the staff checks a data-driven <code>PotionRecipeBook</code> asset against
            the boiled flag, liquid amounts and ingredient counts. The first exact match spawns the potion and records the discovery.
          </p>
          <p>
            Discovery is tracked in a 42-node Potiondex across six categories. Formula visibility and cauldron matching are deliberately
            independent systems, which keeps the progression design flexible.
          </p>
        </>
      ),
    },
    {
      id: "shaders",
      title: "Shaders and feel",
      body: (
        <p>
          Custom Shader Graphs drive the potion liquid, object liquid and the cauldron portal, and a hand-written shader renders the
          mortar's dust ribbon: a GPU-instanced stream of grains that arcs from the mortar into the receiving bowl.
        </p>
      ),
    },
    {
      id: "ai-workflow",
      title: "Documented for AI-assisted development",
      body: (
        <>
          <p>
            The repository is set up so Claude Code and OpenAI Codex can work on it safely. An <code>AGENTS.md</code> file captures project
            rules: preserve <code>.meta</code> files and GUIDs, use <code>FormerlySerializedAs</code> for renamed fields, and treat recipe
            names and enum ordinals as compatibility-sensitive. Gameplay and development guides document where each system's state lives and
            how to verify a change.
          </p>
          <Callout label="Why it matters">
            AI assistants are only as safe as the context they get. Writing down the non-obvious constraints, especially Unity's
            serialisation traps, makes both the AI and any future human collaborator less likely to break saved data.
          </Callout>
        </>
      ),
    },
  ],

  "tetris-inventory": [
    {
      id: "overview",
      title: "Overview",
      body: (
        <>
          <p>
            A Tetris-style grid inventory, like those in <em>Resident Evil 4</em> or <em>Escape from Tarkov</em>, built in Unity for my
            Games Engine Programming module. Items occupy multi-cell footprints, can be rotated and dragged, and are validated before
            placement. Weapons, potions and food are defined as ScriptableObjects.
          </p>
          <p>
            You can try a <a href="#play">browser version</a> of the core placement logic below.
          </p>
        </>
      ),
    },
    {
      id: "data",
      title: "Data model",
      body: (
        <>
          <p>
            The grid is a 2D array of slots. An item of size <em>w × h</em> placed at (<em>x</em>, <em>y</em>) writes a reference to itself
            into every covered slot, and stores its origin so it can be cleanly removed later. Rotation swaps the footprint's width and
            height.
          </p>
          <Figure
            src="/images/CoordinateCalculation.webp"
            alt="Diagram of converting a mouse position to a grid coordinate"
            caption="Mapping the cursor to a grid cell."
          />
        </>
      ),
    },
    {
      id: "validation",
      title: "Placement validation",
      body: (
        <>
          <CodeBlock
            language="csharp"
            file="GridInv.cs"
            href={gh("InventorySystemV2", "InventorySystemV2/InventorySystemV2/Assets/Scripts/Inventory/GridInv.cs")}
            code={`public bool AcceptablePlacementCeck(Item item, int x, int y) {
    var acceptable = true;
    // …
    for (var w = 0; w < item.itemdata.width; w++)
    for (var h = 0; h < item.itemdata.height; h++)
        try {
            if (!item.GetComponent<Item>().rotated) // Swaps width and height if rotated
            {
                if (inventoryItemSlot[x + h, y + w] != false) acceptable = false;
            }
            else {
                if (inventoryItemSlot[x + w, y + h] != false) acceptable = false;
            }
        }
        catch {
            acceptable = false; // Out of bounds
        }
    return acceptable;
}`}
            caption="The original check, which every cell of the footprint must pass."
          />
          <Callout label="Looking back">
            Using an exception as the out-of-bounds check works, but it's slow and hides intent. An explicit bounds test before indexing is
            clearer and cheaper. The browser version below does exactly that. I also first built the system around an observer pattern, then
            switched to a singleton manager to finish within the deadline. That was a pragmatic trade-off I'd revisit with more time.
          </Callout>
          <Figure
            src="/images/rotItem.webp"
            alt="Rotating an item in the inventory grid"
            caption="Rotation swaps the footprint before validation."
          />
        </>
      ),
    },
  ],
};
