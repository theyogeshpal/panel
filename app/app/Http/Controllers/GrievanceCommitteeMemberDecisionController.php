<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GrievanceCommitteeMemberDecisionController extends Controller
{
    /**
     * Display a listing of the resource.
     */

    public function index(Request $request, $grievance_name)
    {
        $userId = auth()->user()->id;

        $grievance_categorie_data = DB::table('grievance_categories')
            ->where('name', $grievance_name)
            ->first();

        $grievance_names = DB::table('grievance_names')
            ->where('grievance_category_id', $grievance_categorie_data->id)
            ->orderBy('name')
            ->get();

        $data = DB::table('grievance as wg')
            ->leftJoin('grievance_committee_members_decisions as cmd', function ($join) use ($userId) {
                $join->on('wg.id', '=', 'cmd.grievance_id')
                    ->where('cmd.member_id', '=', $userId);
            })
            ->leftJoin('grievance_committee_members as gcm', function ($join) use ($grievance_categorie_data) {
                $join->on('cmd.member_id', '=', 'gcm.employee_id')
                    ->where('gcm.member_type', '=', 'Member')
                    ->where('gcm.grievance_category_id', '=', $grievance_categorie_data->id);
            })
            ->join('grievance_names  as gt', 'wg.grievance_name_id', '=', 'gt.id')
            ->join('colleges         as c',  'wg.college_id',        '=', 'c.id')
            ->join('departments      as d',  'wg.department_id',     '=', 'd.id')
            ->join('employees        as e',  'wg.employee_id',       '=', 'e.id')
            ->leftJoin('designations as des', 'e.designation_id',     '=', 'des.id')
            ->leftJoin('name_prefixes as np', 'e.prefix_id',          '=', 'np.id')
            ->where('wg.dean_status', 'Yes')
            ->where('wg.grievance_category_id', '=', $grievance_categorie_data->id)
            ->select(
                'wg.*',
                'gt.name  as grievance_name',
                'cmd.committee_decision',
                'cmd.file as committee_decision_file',
                'c.name as college_name',
                'd.department_name',
                DB::raw("CONCAT(np.prefix_name, ' ', e.first_name, ' ', e.last_name) as employee_full_name"),
                'des.designation_name',
                'e.gender'
            )
            ->orderByDesc('wg.id')
            ->get();

        return view('grievance-committee-members-decisions.index', compact('data', 'grievance_name'));
    }


    /**
     * Show the form for creating a new resource.
     */


    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */

    public function store(Request $request)
    {
        $request->validate([

            'grievance_id'    => 'required',
            'committee_decision'    => 'required',
            'file'                  => 'nullable',

        ]);

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path('uploads/grievance_committee_members_decisions_files'), $filename);
        }

        $grievance = DB::table('grievance')->where('id', $request->grievance_id)->first();
        $grievance_categorie_data = DB::table('grievance_categories')->where('id', $grievance->grievance_category_id)->first();


        $data = [
            'grievance_id'    => $request->grievance_id,
            'committee_decision'    => $request->committee_decision,
            'member_id'             => auth()->user()->id,
            'file'                  => $filename ?? null,
            'created_at'            => now(),
            'updated_at'            => now(),
        ];

        DB::table('grievance_committee_members_decisions')->insert($data);

        return redirect()->route('grievance.committee.members.decisions.index', ['grievance_name' => $grievance_categorie_data->name])->with('success', 'Grievance Committee Member Decision added successfully.');
    }

    /**
     * Show the form for editing the specified resource.
     */

    public function edit(string $id)
    {

        $data = DB::table('grievance')
            ->join('grievance_names', 'grievance.grievance_name_id', '=', 'grievance_names.id')
            ->join('colleges', 'grievance.college_id', '=', 'colleges.id')
            ->join('departments', 'grievance.department_id', '=', 'departments.id')
            ->join('employees', 'grievance.employee_id', '=', 'employees.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'grievance.*',
                'grievance_names.name as grievance_name',
                'colleges.name as college_name',
                'departments.department_name',
                DB::raw("CONCAT(name_prefixes.prefix_name, ' ', employees.first_name, ' ', employees.last_name) as employee_full_name"),
                'designations.designation_name',
                'employees.gender'
            )
            ->where('grievance.id', $id)
            ->first();

        $grievance_categorie_data = DB::table('grievance_categories')->where('id', $data->grievance_category_id)->first();
        $grievance_name = $grievance_categorie_data->name;

        return view('grievance-committee-members-decisions.edit', compact('data', 'grievance_name'));
    }

    // final decision start

    public function final_index(Request $request, $grievance_name)
    {
        $userId = auth()->user()->id;   // Current logged‑in chair person

        $grievance_categorie_data = DB::table('grievance_categories')->where('name', $grievance_name)->first();
        $grievance_names =  DB::table('grievance_names')->where('grievance_category_id', $grievance_categorie_data->id)->orderBy('name')->get();

        $data = DB::table('grievance as wg')

            // Attach decision for the current chair person (even if null)
            ->leftJoin('grievance_chair_person_decisions as cpd', function ($join) use ($userId) {
                $join->on('wg.id', '=', 'cpd.grievance_id')
                    ->where('cpd.chair_person_id', $userId);  // Filter inside JOIN
            })

            // Reference data joins
            ->join('grievance_names  as gt', 'wg.grievance_name_id', '=', 'gt.id')
            ->join('colleges         as c',  'wg.college_id',        '=', 'c.id')
            ->join('departments      as d',  'wg.department_id',     '=', 'd.id')
            ->join('employees        as e',  'wg.employee_id',       '=', 'e.id')
            ->leftJoin('designations as des', 'e.designation_id',     '=', 'des.id')
            ->leftJoin('name_prefixes as np', 'e.prefix_id',          '=', 'np.id')

            // Only dean-approved grievances
            ->where('wg.dean_status', 'Yes')

            // Select all relevant fields
            ->select(
                'wg.*',
                'gt.name  as grievance_name',

                'cpd.chair_person_decision as chair_person_decision',
                'cpd.file                 as chair_person_decision_file',

                'c.name                   as college_name',
                'd.department_name',
                DB::raw("CONCAT(np.prefix_name, ' ', e.first_name, ' ', e.last_name) as employee_full_name"),
                'des.designation_name',
                'e.gender'
            )
            ->where('wg.grievance_category_id', $grievance_categorie_data->id)

            // Show latest first
            ->orderByDesc('wg.id')

            ->get();


        return view('grievance-committee-members-decisions.chair-person.index', compact('data', 'grievance_name'));
    }


    public function final_store(Request $request)
    {
        $request->validate([

            'grievance_id'    => 'required',
            'chair_person_decision'    => 'required',
            'file'                  => 'nullable',

        ]);

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path('uploads/grievance_committee_members_decisions_files'), $filename);
        }

        $grievance = DB::table('grievance')->where('id', $request->grievance_id)->first();
        $grievance_categorie_data = DB::table('grievance_categories')->where('id', $grievance->grievance_category_id)->first();

        $data = [
            'grievance_id'    => $request->grievance_id,
            'chair_person_decision'    => $request->chair_person_decision,
            'chair_person_id'             => auth()->user()->id,
            'file'                  => $filename ?? null,
            'created_at'            => now(),
            'updated_at'            => now(),
        ];

        DB::table('grievance_chair_person_decisions')->insert($data);

        return redirect()->route('grievance.chair.person.decisions.index', ['grievance_name' => $grievance_categorie_data->name])->with('success', 'Grievance Chairperson Decision added successfully.');
    }

    public function final_edit(string $id)
    {
        // grievance detail
        $data = DB::table('grievance')
            ->join('grievance_names', 'grievance.grievance_name_id', '=', 'grievance_names.id')
            ->join('colleges', 'grievance.college_id', '=', 'colleges.id')
            ->join('departments', 'grievance.department_id', '=', 'departments.id')
            ->join('employees', 'grievance.employee_id', '=', 'employees.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'grievance.*',
                'grievance_names.name as grievance_name',
                'colleges.name as college_name',
                'departments.department_name',
                DB::raw("CONCAT(name_prefixes.prefix_name, ' ', employees.first_name, ' ', employees.last_name) as employee_full_name"),
                'designations.designation_name',
                'employees.gender'
            )
            ->where('grievance.id', $id)
            ->first();

        // committee members (Member only, Chairperson exclude)
        $committee_members = DB::table('grievance_committee_members')
            ->leftJoin('grievance_committee_members_decisions', function ($join) use ($data) {
                $join->on('grievance_committee_members.employee_id', '=', 'grievance_committee_members_decisions.member_id')
                    ->where('grievance_committee_members_decisions.grievance_id', '=', $data->id);
            })
            ->leftJoin('employees', 'grievance_committee_members.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'grievance_committee_members.*',
                DB::raw("CONCAT_WS(' ', name_prefixes.prefix_name, employees.first_name, employees.last_name)
                             AS employee_full_name"),
                'grievance_committee_members_decisions.file AS committee_decision_file_name',
                'grievance_committee_members_decisions.committee_decision AS committee_decision_name'
            )
            ->where('grievance_committee_members.member_type', 'Member')
            ->where('grievance_committee_members.grievance_category_id', $data->grievance_category_id)
            ->groupBy(
                'grievance_committee_members.employee_id',
                'grievance_committee_members.id',
                'grievance_committee_members.member_type',
                'grievance_committee_members_decisions.file',
                'grievance_committee_members_decisions.committee_decision',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name'
            )
            ->get();

        // grievance category name
        $grievance_categorie_data = DB::table('grievance_categories')->where('id', $data->grievance_category_id)->first();
        $grievance_name = $grievance_categorie_data->name;

        // return view
        return view('grievance-committee-members-decisions.chair-person.edit', compact('data', 'committee_members', 'grievance_name'));
    }


    public function final_view(string $id)
    {
        // Get grievance basic info
        $grievance = DB::table('grievance')->where('id', $id)->first();

        // Get grievance category
        $grievance_categorie_data = DB::table('grievance_categories')
            ->where('id', $grievance->grievance_category_id)
            ->first();

        $grievance_name = $grievance_categorie_data->name;

        // Get only Members (exclude Chairperson) and remove duplicates
        $committee_members = DB::table('grievance_committee_members')
            ->leftJoin('grievance_committee_members_decisions', function ($join) use ($id) {
                $join->on('grievance_committee_members.employee_id', '=', 'grievance_committee_members_decisions.member_id')
                    ->where('grievance_committee_members_decisions.grievance_id', '=', $id);
            })
            ->leftJoin('employees', 'grievance_committee_members.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'grievance_committee_members.*',
                DB::raw("CONCAT_WS(' ', name_prefixes.prefix_name, employees.first_name, employees.last_name)
                         AS employee_full_name"),
                'grievance_committee_members_decisions.file AS committee_decision_file_name',
                'grievance_committee_members_decisions.committee_decision AS committee_decision_name'
            )
            ->where('grievance_committee_members.member_type', 'Member')
            ->where('grievance_committee_members.grievance_category_id', $grievance->grievance_category_id)
            ->groupBy(
                'grievance_committee_members.employee_id',
                'grievance_committee_members.id',
                'grievance_committee_members.member_type',
                'grievance_committee_members_decisions.file',
                'grievance_committee_members_decisions.committee_decision',
                'name_prefixes.prefix_name',
                'employees.first_name',
                'employees.last_name'
            )
            ->get();

        // Return view
        return view('grievance-committee-members-decisions.chair-person.view', compact('committee_members', 'grievance_name'));
    }

    // final decision end

    // dean start

    public function dean_index(Request $request, $grievance_name)
    {

        $grievance_categorie_data = DB::table('grievance_categories')->where('name', $grievance_name)->first();
        $grievance_names =  DB::table('grievance_names')->where('grievance_category_id', $grievance_categorie_data->id)->orderBy('name')->get();

        $collegeIdsRaw = DB::table('college_heads')->where('college_head', auth()->user()->id)->pluck('college_id');            // Collection: ['1,2', '3', ...]

        /* 2.  Flatten, trim, convert to int, unique → pure array */
        $collegeIds = $collegeIdsRaw
            ->flatMap(function ($ids) {
                return array_map('intval', array_filter(array_map('trim', explode(',', $ids))));
            })
            ->unique()
            ->values()
            ->all();

        $data = DB::table('grievance')
            ->leftjoin('grievance_chair_person_decisions', 'grievance.id', '=', 'grievance_chair_person_decisions.grievance_id')
            ->join('grievance_names', 'grievance.grievance_name_id', '=', 'grievance_names.id')
            ->join('colleges', 'grievance.college_id', '=', 'colleges.id')
            ->join('departments', 'grievance.department_id', '=', 'departments.id')
            ->join('employees', 'grievance.employee_id', '=', 'employees.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'grievance.*',
                'grievance_names.name as grievance_name',

                'grievance_chair_person_decisions.chair_person_decision as chair_person_decision',
                'grievance_chair_person_decisions.file as chair_person_decision_file',

                'colleges.name as college_name',
                'departments.department_name',
                DB::raw("CONCAT(name_prefixes.prefix_name, ' ', employees.first_name, ' ', employees.last_name) as employee_full_name"),
                'designations.designation_name',
                'employees.gender'
            )
            ->whereIn('grievance.college_id', $collegeIds)
            ->where('grievance.grievance_category_id', $grievance_categorie_data->id)
            ->orderByDesc('grievance.id')
            ->get();


        return view('grievance-committee-members-decisions.dean.index', compact('data', 'grievance_name'));
    }


    public function dean_store(Request $request)
    {
        $request->validate([

            'grievance_id'    => 'required',
            'dean_status'    => 'required',

        ]);

        $grievance = DB::table('grievance')->where('id', $request->grievance_id)->first();
        $grievance_categorie_data = DB::table('grievance_categories')->where('id', $grievance->grievance_category_id)->first();

        $data = [
            'dean_status'    => $request->dean_status,
            'created_at'            => now(),
            'updated_at'            => now(),
        ];

        DB::table('grievance')->where('id', $request->grievance_id)->update($data);

        return redirect()->route('grievance.dean.decisions.index', ['grievance_name' => $grievance_categorie_data->name])->with('success', 'Grievance Dean Decision added successfully.');
    }

    public function dean_edit(string $id)
    {

        $data = DB::table('grievance')
            ->where('grievance.id', $id)
            ->first();


        $grievance_categorie_data = DB::table('grievance_categories')->where('id', $data->grievance_category_id)->first();
        $grievance_name = $grievance_categorie_data->name;

        return view('grievance-committee-members-decisions.dean.edit', compact('data', 'grievance_name'));
    }

    public function dean_view(string $id)
    {
        // 1️⃣ Get grievance and category info
        $grievance = DB::table('grievance')->where('id', $id)->first();
        if (!$grievance) abort(404, 'Grievance not found');

        $categoryId = $grievance->grievance_category_id;
        $grievanceCategory = DB::table('grievance_categories')->where('id', $categoryId)->first();
        $grievance_name = $grievanceCategory->name;

        $coll = 'utf8mb4_unicode_ci';

        // 2️⃣ Committee Members (always show)
        $membersQuery = DB::table('grievance_committee_members as cm')
            ->where('cm.grievance_category_id', $categoryId)
            ->where('cm.member_type', 'Member')
            ->leftJoin('employees as e', 'cm.employee_id', '=', 'e.id')
            ->leftJoin('name_prefixes as np', 'e.prefix_id', '=', 'np.id')
            ->leftJoin('grievance_committee_members_decisions as cmd', function ($join) use ($id) {
                $join->on('cm.employee_id', '=', 'cmd.member_id')
                    ->where('cmd.grievance_id', '=', $id);
            })
            ->select(

                DB::raw("'Member' COLLATE $coll as role"),
                'cm.employee_id as person_id',
                DB::raw("CONCAT_WS(' ', np.prefix_name, e.first_name, e.last_name) COLLATE $coll as person_name"),
                'cm.member_type',
                'cmd.committee_decision as decision_text',
                'cmd.file as decision_file'

            );

        // 3️⃣ Chairperson (same category, even if decision NULL)
        $chairQuery = DB::table('grievance_committee_members as cm2')
            ->where('cm2.grievance_category_id', $categoryId)
            ->where('cm2.member_type', 'Chairperson')
            ->leftJoin('employees as ce', 'cm2.employee_id', '=', 'ce.id')
            ->leftJoin('name_prefixes as cnp', 'ce.prefix_id', '=', 'cnp.id')
            ->leftJoin('grievance_chair_person_decisions as cpd', function ($join) use ($id) {
                $join->on('cm2.employee_id', '=', 'cpd.chair_person_id')
                     ->where('cpd.grievance_id', '=', $id);
            })
            ->select(
                DB::raw("'Chairperson' COLLATE $coll as role"),
                'cm2.employee_id as person_id',
                DB::raw("CONCAT_WS(' ', cnp.prefix_name, ce.first_name, ce.last_name) COLLATE $coll as person_name"),
                'cm2.member_type',
                'cpd.chair_person_decision as decision_text',
                'cpd.file as decision_file'
            );

        // 4️⃣ Combine both
        $committee_members = $chairQuery
            ->unionAll($membersQuery)
            ->orderByRaw("FIELD(role, 'Chairperson', 'Member')")
            ->get();

        // 5️⃣ Return view
        return view('grievance-committee-members-decisions.dean.view', [
            'committee_members' => $committee_members,
            'grievance_name' => $grievance_name,
        ]);
    }

    // dean end


}
