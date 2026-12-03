<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AwardDetailsController extends Controller
{

    public function index()
    {
        $award_details = DB::table('award_details')
            ->leftjoin('employees', 'award_details.user_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('awarding_body_organizations', 'award_details.awarding_body_organization', '=', 'awarding_body_organizations.id')
            ->leftjoin('level_of_awards', 'award_details.level_of_award', '=', 'level_of_awards.id')
            ->leftjoin('category_of_awards', 'award_details.category_field_of_award', '=', 'category_of_awards.id')
            ->select(
                'award_details.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'awarding_body_organizations.name as awarding_body_organization',
                'level_of_awards.name as level_of_award',
                'category_of_awards.name as category_field_of_award',
            )
            ->where('award_details.user_id', auth()->user()->id)
            // ->where('award_details.status', 2) // on if approval department head only 1 approval
            ->orderBy('award_details.id', 'DESC')
            ->get();

        $awarding_body_organizations = DB::table('awarding_body_organizations')->get();
        $level_of_awards = DB::table('level_of_awards')->get();
        $category_of_awards = DB::table('category_of_awards')->get();

        return view('award-details.index', compact('award_details', 'level_of_awards', 'category_of_awards', 'awarding_body_organizations'));
    }


    public function store(Request $request)
    {
        // Validate the input
        $request->validate([
            'award_category' => 'required',
            'name_of_the_award' => 'required',
            'awarding_body_organization' => 'required',
            'level_of_award' => 'required',
            'date_of_award' => 'required|date',
            'purpose_reason_for_the_award' => 'required',
            'category_field_of_award' => 'required',
            'file' => 'required',
            'status' => 'required',
        ]);

        // Handle file upload
        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/award_files'), $filename);
        } else {
            return back()->with('error', 'File upload failed.');
        }

        // Insert into DB
        DB::table('award_details')->insert([
            'award_category' => $request->award_category,
            'name_of_the_award' => $request->name_of_the_award,
            'awarding_body_organization' => $request->awarding_body_organization,
            'level_of_award' => $request->level_of_award,
            'date_of_award' => $request->date_of_award,
            'purpose_reason_for_the_award' => $request->purpose_reason_for_the_award,
            'category_field_of_award' => $request->category_field_of_award,
            'file' => $filename,
            'status' => $request->status,
            'user_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->route('award.details.index')->with('success', 'Award Details added successfully.');
    }

    public function edit($id)
    {

        $award_detail = DB::table('award_details')->where('id', $id)->first();

        $awarding_body_organizations = DB::table('awarding_body_organizations')->get();
        $level_of_awards = DB::table('level_of_awards')->get();
        $category_of_awards = DB::table('category_of_awards')->get();

        return view('award-details.edit', compact('award_detail', 'level_of_awards', 'category_of_awards', 'awarding_body_organizations'));
    }

    public function update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'award_category' => 'required',
            'name_of_the_award' => 'required',
            'awarding_body_organization' => 'required',
            'level_of_award' => 'required',
            'date_of_award' => 'required|date',
            'purpose_reason_for_the_award' => 'required',
            'category_field_of_award' => 'required',
            'file' => 'nullable', // optional
            'status' => 'required',
        ]);

        // Prepare update data
        $updateData = [
            'award_category' => $request->award_category,
            'name_of_the_award' => $request->name_of_the_award,
            'awarding_body_organization' => $request->awarding_body_organization,
            'level_of_award' => $request->level_of_award,
            'date_of_award' => $request->date_of_award,
            'purpose_reason_for_the_award' => $request->purpose_reason_for_the_award,
            'category_field_of_award' => $request->category_field_of_award,
            'status' => $request->status,
            'user_id' => auth()->user()->id,
            'updated_at' => now(),
        ];

        // Handle file upload if exists
        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/award_files'), $filename);

            // Add file name to update data
            $updateData['file'] = $filename;
        }

        // Update the record
        DB::table('award_details')->where('id', $id)->update($updateData);

        return redirect()->route('award.details.index')->with('success', 'Award Details updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            // Pehle record fetch karo
            $award = DB::table('award_details')->where('id', $id)->first();

            // File exist hai to delete from folder
            if ($award && $award->file) {
                $filePath = public_path('uploads/award_files/' . $award->file);
                if (file_exists($filePath)) {
                    unlink($filePath);
                }
            }

            // Delete from database
            DB::table('award_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('award.details.index')->with('success', 'Award Details deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('award.details.index')->with('error', 'Failed to delete Award Details.');
        }
    }


    public function approved()
    {
        $award_details = DB::table('award_details')
        ->leftJoin('employees as approver', 'award_details.approved_rejected_by', '=', 'approver.id')
        ->leftJoin('name_prefixes as approver_prefix', 'approver.prefix_id', '=', 'approver_prefix.id')
        ->leftjoin('employees', 'award_details.user_id', '=', 'employees.id')
        ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
        ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
        ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
        ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
        ->leftjoin('awarding_body_organizations', 'award_details.awarding_body_organization', '=', 'awarding_body_organizations.id')
        ->leftjoin('level_of_awards', 'award_details.level_of_award', '=', 'level_of_awards.id')
        ->leftjoin('category_of_awards', 'award_details.category_field_of_award', '=', 'category_of_awards.id')
        ->select(
            'award_details.*',
            'employees.first_name',
            'employees.last_name',
            'designations.designation_name',
            'name_prefixes.prefix_name',
            'departments.department_name',
            'colleges.name as college_name',
            'awarding_body_organizations.name as awarding_body_organization',
            'level_of_awards.name as level_of_award',
            'category_of_awards.name as category_field_of_award',

            'approver_prefix.prefix_name as approver_prefix_name',
            'approver.first_name as approver_first_name',
            'approver.last_name as approver_last_name'
        )
        ->where('award_details.user_id', auth()->user()->id)
        ->where('award_details.status', 1)
        ->orderBy('award_details.id', 'DESC')
        ->get();

        return view('award-details.approved', compact('award_details'));
    }

    public function rejected()
    {
        $award_details = DB::table('award_details')
        ->leftJoin('employees as rejecter', 'award_details.approved_rejected_by', '=', 'rejecter.id')
        ->leftJoin('name_prefixes as rejecter_prefix', 'rejecter.prefix_id', '=', 'rejecter_prefix.id')
        ->leftjoin('employees', 'award_details.user_id', '=', 'employees.id')
        ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
        ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
        ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
        ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
        ->leftjoin('awarding_body_organizations', 'award_details.awarding_body_organization', '=', 'awarding_body_organizations.id')
        ->leftjoin('level_of_awards', 'award_details.level_of_award', '=', 'level_of_awards.id')
        ->leftjoin('category_of_awards', 'award_details.category_field_of_award', '=', 'category_of_awards.id')
        ->select(
            'award_details.*',
            'employees.first_name',
            'employees.last_name',
            'designations.designation_name',
            'name_prefixes.prefix_name',
            'departments.department_name',
            'colleges.name as college_name',
            'awarding_body_organizations.name as awarding_body_organization',
            'level_of_awards.name as level_of_award',
            'category_of_awards.name as category_field_of_award',

            'rejecter_prefix.prefix_name as rejecter_prefix_name',
            'rejecter.first_name as rejecter_first_name',
            'rejecter.last_name as rejecter_last_name'
        )
        ->where('award_details.user_id', auth()->user()->id)
        ->where('award_details.status', 0)
        ->orderBy('award_details.id', 'DESC')
        ->get();



        return view('award-details.rejected', compact('award_details'));
    }



    // Department Head award details Start

    public function department_head_pending()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();


        $award_details = DB::table('award_details')
            ->leftjoin('employees', 'award_details.user_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('awarding_body_organizations', 'award_details.awarding_body_organization', '=', 'awarding_body_organizations.id')
            ->leftjoin('level_of_awards', 'award_details.level_of_award', '=', 'level_of_awards.id')
            ->leftjoin('category_of_awards', 'award_details.category_field_of_award', '=', 'category_of_awards.id')
            ->select(
                'award_details.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'awarding_body_organizations.name as awarding_body_organization',
                'level_of_awards.name as level_of_award',
                'category_of_awards.name as category_field_of_award',
            )
            ->where('award_details.status', 2)
            ->where('employees.department_id', $employee->department_id)
            ->orderBy('award_details.id', 'DESC')
            ->get();

        return view('award-details.department-head.pending', compact('award_details'));
    }

    public function department_head_edit($id)
    {

        $award_detail = DB::table('award_details')->where('id', $id)->first();

        $awarding_body_organizations = DB::table('awarding_body_organizations')->where('id',$award_detail->awarding_body_organization)->first();
        $level_of_awards = DB::table('level_of_awards')->where('id',$award_detail->level_of_award)->first();
        $category_of_awards = DB::table('category_of_awards')->where('id',$award_detail->category_field_of_award)->first();


        return view('award-details.department-head.edit', compact('award_detail', 'level_of_awards', 'category_of_awards', 'awarding_body_organizations'));
    }

    public function department_head_update(Request $request, $id)
    {


        $request->validate([
            'status' => 'required',
            'comment' => 'required',
        ]);


        $timezone = "Asia/Kolkata";
        // Format time in 12-hour format with AM/PM
        $timeWithAmPm = Carbon::now($timezone)->format('Y-m-d h:i:s A');


        $updateData = [
            'status' => $request->status,
            'comment' => $request->comment,
            'approved_rejected_by' => auth()->user()->id,

            'approved_date' => null,
            'rejected_date' => null,
        ];

        if ($request->status == 0) {

            $updateData['rejected_date'] = now();

        } elseif ($request->status == 1) {

            $updateData['approved_date'] = now();
        }

        DB::table('award_details')->where('id', $id)->update($updateData);

        return redirect()->route('award.details.department_head_pending')->with('success', 'Award Details updated successfully.');
    }

    public function department_head_approved()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();


        $award_details = DB::table('award_details')
            ->leftJoin('employees as approver', 'award_details.approved_rejected_by', '=', 'approver.id')
            ->leftJoin('name_prefixes as approver_prefix', 'approver.prefix_id', '=', 'approver_prefix.id')
            ->leftjoin('employees', 'award_details.user_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('awarding_body_organizations', 'award_details.awarding_body_organization', '=', 'awarding_body_organizations.id')
            ->leftjoin('level_of_awards', 'award_details.level_of_award', '=', 'level_of_awards.id')
            ->leftjoin('category_of_awards', 'award_details.category_field_of_award', '=', 'category_of_awards.id')
            ->select(
                'award_details.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'awarding_body_organizations.name as awarding_body_organization',
                'level_of_awards.name as level_of_award',
                'category_of_awards.name as category_field_of_award',

                'approver_prefix.prefix_name as approver_prefix_name',
                'approver.first_name as approver_first_name',
                'approver.last_name as approver_last_name'
            )
            ->where('award_details.status', 1)
            ->where('employees.department_id', $employee->department_id)
            ->orderBy('award_details.id', 'DESC')
            ->get();
        return view('award-details.department-head.approved', compact('award_details'));
    }

    public function department_head_rejected()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();


        $award_details = DB::table('award_details')
            ->leftJoin('employees as rejecter', 'award_details.approved_rejected_by', '=', 'rejecter.id')
            ->leftJoin('name_prefixes as rejecter_prefix', 'rejecter.prefix_id', '=', 'rejecter_prefix.id')
            ->leftjoin('employees', 'award_details.user_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('awarding_body_organizations', 'award_details.awarding_body_organization', '=', 'awarding_body_organizations.id')
            ->leftjoin('level_of_awards', 'award_details.level_of_award', '=', 'level_of_awards.id')
            ->leftjoin('category_of_awards', 'award_details.category_field_of_award', '=', 'category_of_awards.id')
            ->select(
                'award_details.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'awarding_body_organizations.name as awarding_body_organization',
                'level_of_awards.name as level_of_award',
                'category_of_awards.name as category_field_of_award',

                'rejecter_prefix.prefix_name as rejecter_prefix_name',
                'rejecter.first_name as rejecter_first_name',
                'rejecter.last_name as rejecter_last_name'
            )
            ->where('award_details.status', 0)
            ->where('employees.department_id', $employee->department_id)
            ->orderBy('award_details.id', 'DESC')
            ->get();
        return view('award-details.department-head.rejected', compact('award_details'));
    }


    // Department Head award details End



}
