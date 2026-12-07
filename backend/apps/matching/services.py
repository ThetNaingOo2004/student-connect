from apps.accounts.models import StudentProfile, StudentSkill
from apps.projects.models import TeamMember

WEIGHTS = {
    'skill': 0.45,
    'experience': 0.20,
    'role': 0.20,
    'interest': 0.15,
}

LEVEL_RANK = {'Beginner': 1, 'Intermediate': 2, 'Advanced': 3}


def calculate_project_match(user, project):
    """
    Explainable matching engine.
    Calculates deterministic scores and human-readable reasons.
    Never auto-approves applications or adds students to teams.
    """
    profile, _ = StudentProfile.objects.get_or_create(user=user)
    student_skills = {
        ss.skill_id: (ss.skill.name, ss.experience_level)
        for ss in profile.student_skills.select_related('skill')
    }
    student_interests = [i.name.lower() for i in profile.interests.all()]
    student_roles = [r.name.lower() for r in profile.preferred_roles.all()]

    reasons = []

    # 1. Skill Compatibility
    req_skills = list(project.required_skills.select_related('skill'))
    if not req_skills:
        skill_score = 70
    else:
        total = 0.0
        for req in req_skills:
            if req.skill_id in student_skills:
                skill_name, stu_lvl = student_skills[req.skill_id]
                stu_rank = LEVEL_RANK.get(stu_lvl, 1)
                req_rank = LEVEL_RANK.get(req.preferred_level, 2)
                if stu_rank >= req_rank:
                    total += 1.0
                    reasons.append(f'Strong match for {skill_name} requirement ({stu_lvl})')
                else:
                    total += 0.65
                    reasons.append(f'Partial match for {skill_name} ({stu_lvl} vs preferred {req.preferred_level})')
        skill_score = int(round((total / len(req_skills)) * 100))

    # 2. Experience-Level Suitability (Flexible Team Composition)
    targets = list(project.experience_targets.all())
    if not student_skills:
        student_primary_level = 'Beginner'
    else:
        best_rank = max(LEVEL_RANK.get(lvl, 1) for _, lvl in student_skills.values())
        student_primary_level = {1: 'Beginner', 2: 'Intermediate', 3: 'Advanced'}[best_rank]

    if not targets:
        experience_score = 80
        reasons.append(f'Flexible team composition welcomes {student_primary_level}-level contributors')
    else:
        current_counts = {'Beginner': 0, 'Intermediate': 0, 'Advanced': 0}
        active_members = project.memberships.filter(
            membership_status=TeamMember.MembershipStatus.ACTIVE
        ).select_related('student__profile')
        for member in active_members:
            m_prof = getattr(member.student, 'profile', None)
            if not m_prof:
                continue
            m_skills = list(StudentSkill.objects.filter(student=m_prof))
            m_rank = max((LEVEL_RANK.get(s.experience_level, 1) for s in m_skills), default=1)
            m_lvl = {1: 'Beginner', 2: 'Intermediate', 3: 'Advanced'}[m_rank]
            current_counts[m_lvl] += 1

        target_map = {t.experience_level: t.desired_count for t in targets}
        needed_levels = [
            lvl for lvl, desired in target_map.items() if current_counts.get(lvl, 0) < desired
        ]
        if student_primary_level in needed_levels:
            experience_score = 95
            reasons.append(f'Could help improve the team\'s {student_primary_level}-level coverage')
        elif student_primary_level in target_map:
            experience_score = 75
        else:
            experience_score = 60

    # 3. Role Suitability
    proj_roles = [r.role_name.lower() for r in project.roles.all()]
    if not proj_roles:
        role_score = 75
    elif not student_roles:
        role_score = 50
    else:
        matched_roles = [
            pr for pr in proj_roles
            if any(sr in pr or pr in sr for sr in student_roles)
        ]
        if matched_roles:
            role_score = 95
            reasons.append(f'Preferred role aligns with {matched_roles[0].title()}')
        else:
            role_score = 45

    # 4. Interest Compatibility
    project_text = f"{project.title} {project.category.name} {project.short_description} {project.description}".lower()
    if not student_interests:
        interest_score = 50
    else:
        matched_interests = [
            interest for interest in student_interests
            if any(word in project_text for word in interest.split() if len(word) > 2)
        ]
        if matched_interests:
            interest_score = min(100, 70 + 15 * len(matched_interests))
            reasons.append(f'Shares interests with the project ({matched_interests[0].title()})')
        else:
            interest_score = 40

    overall = int(
        round(
            skill_score * WEIGHTS['skill']
            + experience_score * WEIGHTS['experience']
            + role_score * WEIGHTS['role']
            + interest_score * WEIGHTS['interest']
        )
    )

    if not reasons:
        reasons.append('Good opportunity to explore new skills and collaborate with KBU peers')

    return {
        'project_id': project.id,
        'student_id': user.id,
        'match_percentage': overall,
        'skill_score': skill_score,
        'interest_score': interest_score,
        'experience_score': experience_score,
        'role_score': role_score,
        'reasons': reasons[:4],
    }
