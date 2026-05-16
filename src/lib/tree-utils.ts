// Tree layout algorithm and data transformation utilities for Family Tree visualization

// ─── Types ──────────────────────────────────────────────────────────────────

export interface MemberData {
  id: string
  fullName: string
  nickname: string | null
  gender: string
  birthDate: string | null
  isDeceased: boolean
  deathDate: string | null
  profileImage: string | null
  branch: string | null
  generation: number
  fatherId: string | null
  motherId: string | null
  adoptionType: string | null
  user?: { id: string; name: string | null; email: string; image: string | null; role: string } | null
  father?: { id: string; fullName: string } | null
  mother?: { id: string; fullName: string } | null
}

export interface MarriageData {
  id: string
  husbandId: string
  wifeId: string
  status: string
  marriedDate: string | null
  divorcedDate: string | null
  husband: {
    id: string
    fullName: string
    nickname: string | null
    profileImage: string | null
    gender: string
  }
  wife: {
    id: string
    fullName: string
    nickname: string | null
    profileImage: string | null
    gender: string
  }
  children: {
    id: string
    marriageId: string
    childId: string
    parentId: string
    relation: string
    child: {
      id: string
      fullName: string
      nickname: string | null
      gender: string
      profileImage: string | null
    }
  }[]
}

// Layout constants
export const NODE_WIDTH = 170
export const NODE_HEIGHT = 130
export const SPOUSE_GAP = 36
export const SIBLING_GAP = 28
export const GENERATION_GAP = 110
export const FAMILY_GAP = 50

// Positioned node for rendering
export interface PositionedNode {
  id: string
  member: MemberData
  x: number
  y: number
  spouseOf: string | null
  marriageId: string | null
  marriageStatus: string | null
  relation: string | null
  isAdmin: boolean
  generation: number
}

export interface SpouseConnection {
  id: string
  member1Id: string
  member2Id: string
  x1: number
  y1: number
  x2: number
  y2: number
  midX: number
  midY: number
  marriageStatus: string
  marriageId: string
}

export interface ParentChildConnection {
  id: string
  parentMidX: number
  parentMidY: number
  childX: number
  childY: number
  childId: string
  parentMarriageId: string
  relation: string
}

// ─── Internal tree structures ───────────────────────────────────────────────

interface FamilyGroup {
  id: string
  husband: MemberData | null
  wife: MemberData | null
  marriage: MarriageData | null
  children: { child: MemberData; relation: string; marriageId: string }[]
  childGroups: FamilyGroup[]
  // layout
  x: number
  y: number
  width: number
  coupleWidth: number
}

// ─── Build family tree ──────────────────────────────────────────────────────

export function buildFamilyTree(
  members: MemberData[],
  marriages: MarriageData[]
): { nodes: PositionedNode[]; spouseConnections: SpouseConnection[]; parentChildConnections: ParentChildConnection[] } {
  if (members.length === 0) {
    return { nodes: [], spouseConnections: [], parentChildConnections: [] }
  }

  const memberMap = new Map<string, MemberData>()
  members.forEach((m) => memberMap.set(m.id, m))

  // Build marriage map: memberId -> MarriageData[]
  const memberMarriages = new Map<string, MarriageData[]>()
  marriages.forEach((marriage) => {
    const hList = memberMarriages.get(marriage.husbandId) || []
    hList.push(marriage)
    memberMarriages.set(marriage.husbandId, hList)

    const wList = memberMarriages.get(marriage.wifeId) || []
    wList.push(marriage)
    memberMarriages.set(marriage.wifeId, wList)
  })

  // Find which members are children (have parents in the tree)
  const childIds = new Set<string>()
  members.forEach((m) => {
    if (m.fatherId && memberMap.has(m.fatherId)) childIds.add(m.id)
    if (m.motherId && memberMap.has(m.motherId)) childIds.add(m.id)
  })
  // Also check ParentChild links from marriages
  marriages.forEach((marriage) => {
    marriage.children.forEach((pc) => {
      if (memberMap.has(pc.childId)) {
        childIds.add(pc.childId)
      }
    })
  })

  // Find root members (not children of anyone in the tree)
  const rootMembers = members.filter((m) => !childIds.has(m.id))

  // ─── Build family groups recursively ───────────────────────────────────

  const processedIds = new Set<string>() // All member IDs that have been placed in a group
  const rootGroups: FamilyGroup[] = []

  function sortChildren(children: { child: MemberData; relation: string; marriageId: string }[]) {
    children.sort((a, b) => {
      const order: Record<string, number> = { biological: 0, adopted: 1, step: 2 }
      return (order[a.relation] ?? 3) - (order[b.relation] ?? 3)
    })
  }

  function getChildrenFromMarriage(marriage: MarriageData): { child: MemberData; relation: string; marriageId: string }[] {
    const children: { child: MemberData; relation: string; marriageId: string }[] = []
    marriage.children.forEach((pc) => {
      const child = memberMap.get(pc.childId)
      if (child) {
        children.push({ child, relation: pc.relation, marriageId: marriage.id })
      }
    })
    return children
  }

  // Create a family group for a member and their spouse
  // This handles creating the group and recursively building child groups
  function createFamilyGroup(memberId: string): FamilyGroup | null {
    if (processedIds.has(memberId)) return null

    const member = memberMap.get(memberId)
    if (!member) return null

    const mMarriages = memberMarriages.get(memberId) || []

    if (mMarriages.length > 0) {
      // Create group for the first marriage (primary)
      const marriage = mMarriages[0]
      return createGroupFromMarriage(marriage)
    } else {
      // Single member, no marriage
      processedIds.add(memberId)
      return {
        id: `single-${member.id}`,
        husband: member.gender === 'male' ? member : null,
        wife: member.gender === 'female' ? member : null,
        marriage: null,
        children: [],
        childGroups: [],
        x: 0,
        y: 0,
        width: 0,
        coupleWidth: 0,
      }
    }
  }

  function createGroupFromMarriage(marriage: MarriageData): FamilyGroup {
    const husband = memberMap.get(marriage.husbandId) || null
    const wife = memberMap.get(marriage.wifeId) || null

    if (husband) processedIds.add(husband.id)
    if (wife) processedIds.add(wife.id)

    const children = getChildrenFromMarriage(marriage)
    sortChildren(children)

    const group: FamilyGroup = {
      id: marriage.id,
      husband,
      wife,
      marriage,
      children,
      childGroups: [],
      x: 0,
      y: 0,
      width: 0,
      coupleWidth: 0,
    }

    // Recursively build child groups for this group's children
    buildChildGroups(group)

    // Handle additional marriages for the primary member (the one who appears in multiple marriages)
    const primaryMember = husband || wife
    if (primaryMember) {
      const primaryMarriages = memberMarriages.get(primaryMember.id) || []
      for (let i = 1; i < primaryMarriages.length; i++) {
        const extraMarriage = primaryMarriages[i]
        const extraHusband = memberMap.get(extraMarriage.husbandId) || null
        const extraWife = memberMap.get(extraMarriage.wifeId) || null

        if (extraHusband) processedIds.add(extraHusband.id)
        if (extraWife) processedIds.add(extraWife.id)

        const extraChildren = getChildrenFromMarriage(extraMarriage)
        sortChildren(extraChildren)

        const extraGroup: FamilyGroup = {
          id: extraMarriage.id,
          husband: extraHusband,
          wife: extraWife,
          marriage: extraMarriage,
          children: extraChildren,
          childGroups: [],
          x: 0,
          y: 0,
          width: 0,
          coupleWidth: 0,
        }

        buildChildGroups(extraGroup)
        group.childGroups.push(extraGroup)
      }
    }

    return group
  }

  function buildChildGroups(group: FamilyGroup) {
    for (const { child } of group.children) {
      if (processedIds.has(child.id)) continue
      const childGroup = createFamilyGroup(child.id)
      if (childGroup) {
        group.childGroups.push(childGroup)
      }
    }
  }

  // Process root members to create family groups
  // We process them one by one, and recursively build child groups,
  // which will mark spouses of children as processed before we get to them as roots
  for (const member of rootMembers) {
    if (processedIds.has(member.id)) continue

    const group = createFamilyGroup(member.id)
    if (group) {
      rootGroups.push(group)
    }
  }

  // Handle any remaining unprocessed members (orphans not connected to the main tree)
  for (const member of members) {
    if (processedIds.has(member.id)) continue
    const group = createFamilyGroup(member.id)
    if (group) {
      rootGroups.push(group)
    }
  }

  // ─── Calculate layout ──────────────────────────────────────────────────

  function calcGroupWidth(group: FamilyGroup): number {
    const hasSpouse = group.husband && group.wife
    const coupleWidth = hasSpouse
      ? NODE_WIDTH * 2 + SPOUSE_GAP
      : NODE_WIDTH

    group.coupleWidth = coupleWidth

    if (group.childGroups.length === 0 && group.children.length === 0) {
      group.width = coupleWidth
      return coupleWidth
    }

    // Width needed by child groups (those with their own families)
    let childrenWidth = 0
    group.childGroups.forEach((cg, i) => {
      childrenWidth += calcGroupWidth(cg)
      if (i < group.childGroups.length - 1) {
        childrenWidth += SIBLING_GAP
      }
    })

    // Account for single children (no own family group)
    const childrenWithGroups = new Set(
      group.childGroups.flatMap((cg) => [cg.husband?.id, cg.wife?.id].filter(Boolean))
    )
    const singleChildren = group.children.filter(
      (c) => !childrenWithGroups.has(c.child.id)
    )
    if (singleChildren.length > 0) {
      childrenWidth += singleChildren.length * NODE_WIDTH + (singleChildren.length - 1) * SIBLING_GAP
    }

    // Add gap between child groups and single children if both exist
    if (group.childGroups.length > 0 && singleChildren.length > 0) {
      childrenWidth += SIBLING_GAP
    }

    group.width = Math.max(coupleWidth, childrenWidth)
    return group.width
  }

  function positionGroup(group: FamilyGroup, startX: number, generation: number) {
    group.y = generation * (NODE_HEIGHT + GENERATION_GAP)

    // Center the couple above their children
    const coupleStartX = startX + (group.width - group.coupleWidth) / 2
    group.x = coupleStartX

    // Calculate total children width for centering
    const childrenWithGroups = new Set(
      group.childGroups.flatMap((cg) => [cg.husband?.id, cg.wife?.id].filter(Boolean))
    )
    const singleChildren = group.children.filter(
      (c) => !childrenWithGroups.has(c.child.id)
    )

    // Calculate total width of all child elements
    let totalChildWidth = 0
    group.childGroups.forEach((cg, i) => {
      totalChildWidth += cg.width
      if (i < group.childGroups.length - 1) totalChildWidth += SIBLING_GAP
    })
    if (singleChildren.length > 0) {
      if (group.childGroups.length > 0) totalChildWidth += SIBLING_GAP
      totalChildWidth += singleChildren.length * NODE_WIDTH + (singleChildren.length - 1) * SIBLING_GAP
    }

    let childX = startX + (group.width - totalChildWidth) / 2

    // Position child groups
    group.childGroups.forEach((cg) => {
      positionGroup(cg, childX, generation + 1)
      childX += cg.width + SIBLING_GAP
    })

    // Single children positions will be calculated during rendering
  }

  // Calculate all group widths
  rootGroups.forEach(calcGroupWidth)

  // Position root groups
  let currentX = 0
  rootGroups.forEach((group) => {
    positionGroup(group, currentX, 0)
    currentX += group.width + FAMILY_GAP
  })

  // ─── Collect positioned nodes and connections ──────────────────────────

  const nodes: PositionedNode[] = []
  const spouseConnections: SpouseConnection[] = []
  const parentChildConnections: ParentChildConnection[] = []

  function collectFromGroup(group: FamilyGroup) {
    const gen = group.y / (NODE_HEIGHT + GENERATION_GAP)

    // Add husband node
    if (group.husband) {
      nodes.push({
        id: group.husband.id,
        member: group.husband,
        x: group.x,
        y: group.y,
        spouseOf: group.wife?.id || null,
        marriageId: group.marriage?.id || null,
        marriageStatus: group.marriage?.status || null,
        relation: null,
        isAdmin: group.husband.user?.role === 'admin',
        generation: gen,
      })
    }

    // Add wife node
    if (group.wife) {
      const wifeX = group.husband ? group.x + NODE_WIDTH + SPOUSE_GAP : group.x
      nodes.push({
        id: group.wife.id,
        member: group.wife,
        x: wifeX,
        y: group.y,
        spouseOf: group.husband?.id || null,
        marriageId: group.marriage?.id || null,
        marriageStatus: group.marriage?.status || null,
        relation: null,
        isAdmin: group.wife.user?.role === 'admin',
        generation: gen,
      })
    }

    // Add spouse connection
    if (group.husband && group.wife) {
      const hX = group.x + NODE_WIDTH
      const wX = group.x + NODE_WIDTH + SPOUSE_GAP
      const midY = group.y + NODE_HEIGHT / 2
      spouseConnections.push({
        id: `spouse-${group.id}`,
        member1Id: group.husband.id,
        member2Id: group.wife.id,
        x1: hX,
        y1: midY,
        x2: wX,
        y2: midY,
        midX: (hX + wX) / 2,
        midY,
        marriageStatus: group.marriage?.status || 'married',
        marriageId: group.marriage?.id || '',
      })
    }

    // Determine which children have their own groups
    const childrenWithGroups = new Set(
      group.childGroups.flatMap((cg) => [cg.husband?.id, cg.wife?.id].filter(Boolean))
    )

    const singleChildren = group.children.filter(
      (c) => !childrenWithGroups.has(c.child.id)
    )

    // Position single children centered below parents
    if (singleChildren.length > 0) {
      // Find where to place single children - after the last child group
      // We need to calculate their starting X position
      const parentCenterX = group.x + group.coupleWidth / 2

      // Calculate where child groups end
      let singleChildrenStartX: number
      if (group.childGroups.length > 0) {
        // Place single children after the last child group
        const lastChildGroup = group.childGroups[group.childGroups.length - 1]
        singleChildrenStartX = lastChildGroup.x + lastChildGroup.width + SIBLING_GAP
      } else {
        // No child groups, center single children under parents
        const totalWidth = singleChildren.length * NODE_WIDTH + (singleChildren.length - 1) * SIBLING_GAP
        singleChildrenStartX = parentCenterX - totalWidth / 2
      }

      singleChildren.forEach(({ child, relation }) => {
        nodes.push({
          id: child.id,
          member: child,
          x: singleChildrenStartX,
          y: (gen + 1) * (NODE_HEIGHT + GENERATION_GAP),
          spouseOf: null,
          marriageId: null,
          marriageStatus: null,
          relation,
          isAdmin: false,
          generation: gen + 1,
        })
        singleChildrenStartX += NODE_WIDTH + SIBLING_GAP
      })
    }

    // Add parent-child connections for ALL children
    const parentCenterX = group.x + group.coupleWidth / 2
    const parentBottomY = group.y + NODE_HEIGHT

    group.children.forEach(({ child, relation, marriageId }) => {
      const childNode = nodes.find((n) => n.id === child.id)
      if (childNode) {
        parentChildConnections.push({
          id: `pc-${group.id}-${child.id}`,
          parentMidX: parentCenterX,
          parentMidY: parentBottomY,
          childX: childNode.x + NODE_WIDTH / 2,
          childY: childNode.y,
          childId: child.id,
          parentMarriageId: marriageId,
          relation,
        })
      }
    })

    // Recursively collect from child groups
    group.childGroups.forEach(collectFromGroup)
  }

  rootGroups.forEach(collectFromGroup)

  return { nodes, spouseConnections, parentChildConnections }
}

// ─── Helper utilities ───────────────────────────────────────────────────────

export function getBirthYear(birthDate: string | null): string {
  if (!birthDate) return '?'
  try {
    return new Date(birthDate).getFullYear().toString()
  } catch {
    return '?'
  }
}

export function getRelationshipLabel(relation: string | null, gender: string): string {
  if (!relation || relation === 'biological') return ''
  const labels: Record<string, Record<string, string>> = {
    adopted: { male: 'Anak Angkat', female: 'Anak Angkat' },
    step: { male: 'Anak Tiri', female: 'Anak Tiri' },
  }
  return labels[relation]?.[gender] || relation
}

export function getMarriageStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    married: 'Menikah',
    divorced: 'Bercerai',
    separated: 'Berpisah',
    widowed: 'Janda/Duda',
  }
  return labels[status] || status
}

export function getMarriageStatusColor(status: string): string {
  const colors: Record<string, string> = {
    married: 'text-rose-500',
    divorced: 'text-gray-500',
    separated: 'text-amber-500',
    widowed: 'text-purple-500',
  }
  return colors[status] || 'text-gray-400'
}

// Calculate the bounding box of all nodes
export function getTreeBounds(nodes: PositionedNode[]): { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number } {
  if (nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 800, maxY: 600, width: 800, height: 600 }
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  nodes.forEach((n) => {
    minX = Math.min(minX, n.x)
    minY = Math.min(minY, n.y)
    maxX = Math.max(maxX, n.x + NODE_WIDTH)
    maxY = Math.max(maxY, n.y + NODE_HEIGHT)
  })

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  }
}

// Get unique branches/margas from member data
export function getUniqueBranches(members: MemberData[]): string[] {
  const branches = new Set<string>()
  members.forEach((m) => {
    if (m.branch) branches.add(m.branch)
  })
  return Array.from(branches).sort()
}

// Search members by name
export function searchMembers(members: MemberData[], query: string): Set<string> {
  if (!query.trim()) return new Set(members.map((m) => m.id))
  const q = query.toLowerCase().trim()
  return new Set(
    members
      .filter(
        (m) =>
          m.fullName.toLowerCase().includes(q) ||
          (m.nickname && m.nickname.toLowerCase().includes(q))
      )
      .map((m) => m.id)
  )
}
