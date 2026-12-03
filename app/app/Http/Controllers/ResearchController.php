<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ResearchController extends Controller
{

    public function index()
    {
        $colleges = DB::table('colleges')->get();
        $departments = DB::table('departments')->get();
        $designations = DB::table('designations')->get();
        $nature_of_employment = DB::table('statuses')->get();
        $disciplines = DB::table('disciplines')->orderBy('discipline_name', 'asc')->get();


        $employee_research_projects_details = DB::table('employee_research_projects_details')
            ->where('employee_research_projects_details.employee_id', auth()->user()->id)
            ->select(
                'employee_research_projects_details.*',
            )
            ->get();

        $employee_phd_guidance_details = DB::table('employee_phd_guidance_details')
            ->leftjoin('colleges', 'employee_phd_guidance_details.college_id', '=', 'colleges.id')
            ->leftjoin('departments', 'employee_phd_guidance_details.department_id', '=', 'departments.id')
            ->leftjoin('disciplines', 'employee_phd_guidance_details.discipline_id', '=', 'disciplines.id')
            ->where('employee_phd_guidance_details.employee_id', auth()->user()->id)
            ->select(
                'employee_phd_guidance_details.*',
                'colleges.name as college_name',
                'departments.department_name as department_name',
                'disciplines.discipline_name as discipline_name',

            )
            ->get();

        $employee_pg_guidance_details = DB::table('employee_pg_guidance_details')
            ->leftjoin('colleges', 'employee_pg_guidance_details.college_id', '=', 'colleges.id')
            ->leftjoin('departments', 'employee_pg_guidance_details.department_id', '=', 'departments.id')
            ->where('employee_pg_guidance_details.employee_id', auth()->user()->id)
            ->select(
                'employee_pg_guidance_details.*',
                'colleges.name as college_name',
                'departments.department_name as department_name',

            )
            ->get();

        $employee_fellowship_details = DB::table('employee_fellowship_details')
            ->where('employee_fellowship_details.employee_id', auth()->user()->id)
            ->select(
                'employee_fellowship_details.*',

            )
            ->get();

        $employee_academic_fellowship_details = DB::table('employee_academic_fellowship_details')
            ->where('employee_academic_fellowship_details.employee_id', auth()->user()->id)
            ->select(
                'employee_academic_fellowship_details.*',

            )
            ->get();

        $employee_foreign_translation_details = DB::table('employee_foreign_translation_details')
            ->where('employee_foreign_translation_details.employee_id', auth()->user()->id)
            ->select(
                'employee_foreign_translation_details.*',

            )
            ->get();

        $employee_honour_and_awards_details = DB::table('employee_honour_and_awards_details')
            ->where('employee_honour_and_awards_details.employee_id', auth()->user()->id)
            ->select(
                'employee_honour_and_awards_details.*',

            )
            ->get();

        $employee_other_research_activities_details = DB::table('employee_other_research_activities_details')
            ->where('employee_other_research_activities_details.employee_id', auth()->user()->id)
            ->select(
                'employee_other_research_activities_details.*',

            )
            ->get();

        $employee_for_organizational_membership_details = DB::table('employee_for_organizational_membership_details')
            ->where('employee_for_organizational_membership_details.employee_id', auth()->user()->id)
            ->select(
                'employee_for_organizational_membership_details.*',

            )
            ->get();

        $employee_for_publication_details = DB::table('employee_for_publication_details')
            ->where('employee_for_publication_details.employee_id', auth()->user()->id)
            ->select(
                'employee_for_publication_details.*',

            )
            ->get();


        $employee_for_event_details = DB::table('employee_for_event_details')
            ->where('employee_for_event_details.employee_id', auth()->user()->id)
            ->select(
                'employee_for_event_details.*',
            )
            ->get();

        $employee_seed_money_for_research_details = DB::table('employee_seed_money_for_research_details')
            ->where('employee_seed_money_for_research_details.employee_id', auth()->user()->id)
            ->select(
                'employee_seed_money_for_research_details.*',
            )
            ->get();


        $employee_consultancy_details_details = DB::table('employee_consultancy_details_details')
            ->where('employee_consultancy_details_details.employee_id', auth()->user()->id)
            ->select(
                'employee_consultancy_details_details.*',
            )
            ->get();





        return view('process.research', compact(
            'colleges',
            'departments',
            'designations',
            'nature_of_employment',
            'disciplines',
            'employee_research_projects_details',
            'employee_phd_guidance_details',
            'employee_pg_guidance_details',
            'employee_fellowship_details',
            'employee_academic_fellowship_details',
            'employee_foreign_translation_details',
            'employee_honour_and_awards_details',
            'employee_other_research_activities_details',
            'employee_for_organizational_membership_details',
            'employee_for_publication_details',
            'employee_for_event_details',
            'employee_seed_money_for_research_details',
            'employee_consultancy_details_details',
        ));
    }


    // research-projects start
    public function research_projects_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'status' => 'required',
            'title_of_the_project' => 'required',
            'year_of_project_sanction' => 'required',
            'from_date' => 'required',
            'to_date' => 'nullable',
            'duration_month' => 'nullable',
            'funding_source' => 'required',
            'type' => 'nullable',
            'role' => 'nullable',
            'fund_received_in_hed_uttar_pradesh' => 'nullable',
            'output' => 'nullable',
        ]);

        // Check if a Research Projects with the same name and category already exists
        $exists = DB::table('employee_research_projects_details')
            ->where('status', $request->status)
            ->where('title_of_the_project', $request->title_of_the_project)
            ->where('year_of_project_sanction', $request->year_of_project_sanction)
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
            ->where('duration_month', $request->duration_month)
            ->where('funding_source', $request->funding_source)
            ->where('type', $request->type)
            ->where('role', $request->role)
            ->where('fund_received_in_hed_uttar_pradesh', $request->fund_received_in_hed_uttar_pradesh)
            ->where('output', $request->output)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.research.index') . '#ResearchProject')->with('error', 'Research Projects already exists for this category.');
        }


        $data = [
            'status' => $request->status,
            'title_of_the_project'    => $request->title_of_the_project,
            'year_of_project_sanction'    => $request->year_of_project_sanction,
            'from_date' => $request->from_date,
            'to_date'       => $request->to_date ?? 'Present Working',
            'duration_month' => $request->duration_month,
            'funding_source'     => $request->funding_source,
            'type'     => $request->type,
            'role'     => $request->role,
            'fund_received_in_hed_uttar_pradesh'     => $request->fund_received_in_hed_uttar_pradesh,
            'output'     => $request->output,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_research_projects_details')->where('id', $request->id)->update($data);
            $message = 'Research Projects updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_research_projects_details')->insert($data);
            $message = 'Research Projects added successfully.';
        }


        return redirect()->to(route('employee.research.index') . '#ResearchProject')->with('success', $message);
    }

    public function research_projects_edit($id)
    {
        $experience = DB::table('employee_research_projects_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.research.index') . '#ResearchProject')->with('error', 'Research Projects not found.');
        }

        return response()->json($experience);
    }

    public function research_projects_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_research_projects_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.research.index') . '#ResearchProject')->with('success', 'Research Projects deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.research.index') . '#ResearchProject')->with('error', 'Failed to delete Research Projects.');
        }
    }
    // research-projects end




    // phd-guidance start
    public function phd_guidance_store(Request $request)
    {
        // Dynamic Validation
        $rules = [
            'status' => 'required',
            'name_of_the_student' => 'required',
            'college_id' => 'required',
            'department_id' => 'required',
            'subject' => 'required',
            'country' => 'required',
            'title_of_thesis' => 'required',
            'role' => 'required',
            'registration_date' => 'required',
            'id_no' => 'required',
            'discipline_id' => 'required',
        ];

        // Status wise validation
        if ($request->status == "Ongoing") {
            $rules['semester'] = 'required';
        }

        if ($request->status == "Submitted") {
            $rules['submission_date'] = 'required|date';
        }

        if ($request->status == "Awarded") {
            $rules['submission_date'] = 'required|date';
            $rules['award_date'] = 'required|date';
            $rules['post_phd_placement'] = 'required';
        }

        // Validate
        $request->validate($rules);

        // ========== NULL CLEANING LOGIC ==========

        $submissionDate = $request->submission_date;
        $awardDate = $request->award_date;
        $postPhdPlacement = $request->post_phd_placement;
        $SemesterData = $request->semester;

        if ($request->status == "Ongoing") {
            $submissionDate = null;
            $awardDate = null;
            $postPhdPlacement = null;
        }

        if ($request->status == "Submitted") {
            $awardDate = null;
            $postPhdPlacement = null;
            $$SemesterData = null;
        }

        if ($request->status == "Awarded") {
            $$SemesterData = null;
            // keep all three
        }

        // ========================================

        // Data array
        $data = [
            'status' => $request->status,
            'semester' => $SemesterData,
            'id_no' => $request->id_no,
            'discipline_id' => $request->discipline_id,
            'submission_date' => $submissionDate,
            'award_date' => $awardDate,
            'post_phd_placement' => $postPhdPlacement,
            'name_of_the_student' => $request->name_of_the_student,
            'college_id' => $request->college_id,
            'department_id' => $request->department_id,
            'subject' => $request->subject,
            'subject_minor' => $request->subject_minor,
            'country' => $request->country,
            'title_of_thesis' => $request->title_of_thesis,
            'role' => $request->role,
            'registration_date' => $request->registration_date,
            'employee_id' => auth()->id(),
            'updated_at' => now(),
        ];

        // Insert/Update
        if ($request->id) {
            DB::table('employee_phd_guidance_details')
                ->where('id', $request->id)
                ->update($data);

            $msg = 'Phd Guidance Details updated successfully.';
        } else {
            $data['created_at'] = now();
            DB::table('employee_phd_guidance_details')->insert($data);

            $msg = 'Phd Guidance Details added successfully.';
        }

        return redirect()
            ->to(route('employee.research.index') . '#ResearchGuidance')
            ->with('success', $msg);
    }


    public function phd_guidance_edit($id)
    {
        $experience = DB::table('employee_phd_guidance_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.research.index') . '#ResearchGuidance')->with('error', 'Phd Guidance Details not found.');
        }

        return response()->json($experience);
    }

    public function phd_guidance_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_phd_guidance_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.research.index') . '#ResearchGuidance')->with('success', 'Phd Guidance Details deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.research.index') . '#ResearchGuidance')->with('error', 'Failed to delete Phd Guidance Details.');
        }
    }

    // phd-guidance end



    // pg-guidance start
    public function pg_guidance_store(Request $request)
    {
        // Dynamic Validation
        $rules = [
            'status' => 'required',
            'name_of_the_student' => 'required',
            'college_id' => 'required',
            'department_id' => 'required',
            'subject' => 'required',
            'country' => 'required',
            'title_of_thesis' => 'required',
            'role' => 'required',
            'registration_date' => 'required',
            'roll_no' => 'required',
            'semester' => 'nullable',
            'remarks' => 'required',
        ];

        // Status wise validation
        if ($request->status == "Ongoing") {
            $rules['semester'] = 'required';
        }

        if ($request->status == "Submitted") {
            $rules['submission_date'] = 'required';
        }

        if ($request->status == "Awarded") {
            $rules['submission_date'] = 'required';
            $rules['award_date'] = 'required';
            $rules['post_pg_placement'] = 'required';
        }

        // Validate
        $request->validate($rules);

        // ========== NULL CLEANING LOGIC ==========

        $submissionDate = $request->submission_date;
        $awardDate = $request->award_date;
        $postPgPlacement = $request->post_pg_placement;
        $Semester = $request->semester;

        if ($request->status == "Ongoing") {
            $submissionDate = null;
            $awardDate = null;
            $postPgPlacement = null;

        }

        if ($request->status == "Submitted") {
            $awardDate = null;
            $postPgPlacement = null;
            $Semester = null;
        }

        if ($request->status == "Awarded") {
            $Semester = null;
            // keep all three
        }

        // ========================================

        // Data array
        $data = [
            'status' => $request->status,
            'submission_date' => $submissionDate,
            'award_date' => $awardDate,
            'post_pg_placement' => $postPgPlacement,
            'name_of_the_student' => $request->name_of_the_student,
            'college_id' => $request->college_id,
            'department_id' => $request->department_id,
            'subject' => $request->subject,
            'country' => $request->country,
            'title_of_thesis' => $request->title_of_thesis,
            'role' => $request->role,
            'registration_date' => $request->registration_date,
            'roll_no' => $request->roll_no,
            'semester' => $Semester,
            'remarks' => $request->remarks,
            'employee_id' => auth()->id(),
            'updated_at' => now(),
        ];

        // Insert/Update
        if ($request->id) {
            DB::table('employee_pg_guidance_details')
                ->where('id', $request->id)
                ->update($data);

            $msg = 'M.phil./PG Guidance Details updated successfully.';
        } else {
            $data['created_at'] = now();
            DB::table('employee_pg_guidance_details')->insert($data);

            $msg = 'M.phil./PG Guidance Details added successfully.';
        }

        return redirect()
            ->to(route('employee.research.index') . '#ResearchGuidance')
            ->with('success', $msg);
    }


    public function pg_guidance_edit($id)
    {
        $experience = DB::table('employee_pg_guidance_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.research.index') . '#ResearchGuidance')->with('error', 'M.phil./PG Guidance Details not found.');
        }

        return response()->json($experience);
    }

    public function pg_guidance_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_pg_guidance_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.research.index') . '#ResearchGuidance')->with('success', 'M.phil./PG Guidance Details deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.research.index') . '#ResearchGuidance')->with('error', 'Failed to delete M.phil./PG Guidance Details.');
        }
    }

    // pg-guidance end


    // fellowship start
    public function fellowship_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name_of_the_fellowship' => 'required',
            'fellowship_body' => 'required',
            'from_date' => 'required',
            'to_date' => 'required',
            'level' => 'required',
        ]);

        // Check if a Fellowship Details with the same name and category already exists
        $exists = DB::table('employee_fellowship_details')
            ->where('name_of_the_fellowship', $request->name_of_the_fellowship)
            ->where('fellowship_body', $request->fellowship_body)
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
            ->where('level', $request->level)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.research.index') . '#FellowshipDetails')->with('error', 'Fellowship Details already exists for this category.');
        }


        $data = [
            'name_of_the_fellowship' => $request->name_of_the_fellowship,
            'fellowship_body'    => $request->fellowship_body,
            'from_date' => $request->from_date,
            'to_date'       => $request->to_date ?? 'Present Working',
            'level'    => $request->level,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_fellowship_details')->where('id', $request->id)->update($data);
            $message = 'Fellowship Details updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_fellowship_details')->insert($data);
            $message = 'Fellowship Details added successfully.';
        }


        return redirect()->to(route('employee.research.index') . '#FellowshipDetails')->with('success', $message);
    }

    public function fellowship_edit($id)
    {
        $experience = DB::table('employee_fellowship_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.research.index') . '#FellowshipDetails')->with('error', 'Fellowship Details not found.');
        }

        return response()->json($experience);
    }

    public function fellowship_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_fellowship_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.research.index') . '#FellowshipDetails')->with('success', 'Fellowship Details deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.research.index') . '#FellowshipDetails')->with('error', 'Failed to delete Fellowship Details.');
        }
    }
    // fellowship end




    // academic fellowship start
    public function academic_fellowship_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name_of_the_academic' => 'required',
            'name_of_the_award' => 'required',
            'level' => 'required',
            'year_of_the_award' => 'required',

        ]);

        // Check if a Academic Fellowship Details with the same name and category already exists
        $exists = DB::table('employee_academic_fellowship_details')
            ->where('name_of_the_academic', $request->name_of_the_academic)
            ->where('name_of_the_award', $request->name_of_the_award)
            ->where('level', $request->level)
            ->where('year_of_the_award', $request->year_of_the_award)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.research.index') . '#FellowshipDetails')->with('error', 'Academic Fellowship Details already exists for this category.');
        }


        $data = [
            'name_of_the_academic' => $request->name_of_the_academic,
            'name_of_the_award'    => $request->name_of_the_award,
            'level' => $request->level,
            'year_of_the_award'       => $request->year_of_the_award,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_academic_fellowship_details')->where('id', $request->id)->update($data);
            $message = 'Academic Fellowship Details updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_academic_fellowship_details')->insert($data);
            $message = 'Academic Fellowship Details added successfully.';
        }


        return redirect()->to(route('employee.research.index') . '#FellowshipDetails')->with('success', $message);
    }

    public function academic_fellowship_edit($id)
    {
        $experience = DB::table('employee_academic_fellowship_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.research.index') . '#FellowshipDetails')->with('error', 'Academic Fellowship Details not found.');
        }

        return response()->json($experience);
    }

    public function academic_fellowship_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_academic_fellowship_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.research.index') . '#FellowshipDetails')->with('success', 'Academic Fellowship Details deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.research.index') . '#FellowshipDetails')->with('error', 'Failed to delete Academic Fellowship Details.');
        }
    }
    // academic fellowship end




    // foreign translation start

    public function foreign_translation_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'published_as' => 'required',
            'title' => 'required',
            'book_title' => 'required',
            'author' => 'required',
            'co_author' => 'required',
            'no_of_authors' => 'required',
            'no_of_pages' => 'required',
            'publisher_name' => 'required',
            'isbn_issn' => 'required',
            'published_date' => 'required',

        ]);

        // Check if a Foreign Translation Details with the same name and category already exists
        $exists = DB::table('employee_foreign_translation_details')
            ->where('published_as', $request->published_as)
            ->where('title', $request->title)
            ->where('book_title', $request->book_title)
            ->where('author', $request->author)
            ->where('co_author', $request->co_author)
            ->where('no_of_authors', $request->no_of_authors)
            ->where('no_of_pages', $request->no_of_pages)
            ->where('publisher_name', $request->publisher_name)
            ->where('isbn_issn', $request->isbn_issn)
            ->where('published_date', $request->published_date)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.research.index') . '#ForeignTranslation')->with('error', 'Foreign Translation Details already exists for this category.');
        }


        $data = [
            'published_as' => $request->published_as,
            'title'    => $request->title,
            'book_title' => $request->book_title,
            'author'       => $request->author,
            'co_author'       => $request->co_author,
            'no_of_authors'       => $request->no_of_authors,
            'no_of_pages'       => $request->no_of_pages,
            'publisher_name'       => $request->publisher_name,
            'isbn_issn'       => $request->isbn_issn,
            'published_date'       => $request->published_date,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_foreign_translation_details')->where('id', $request->id)->update($data);
            $message = 'Foreign Translation Details updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_foreign_translation_details')->insert($data);
            $message = 'Foreign Translation Details added successfully.';
        }


        return redirect()->to(route('employee.research.index') . '#ForeignTranslation')->with('success', $message);
    }

    public function foreign_translation_edit($id)
    {
        $experience = DB::table('employee_foreign_translation_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.research.index') . '#ForeignTranslation')->with('error', 'Foreign Translation Details not found.');
        }

        return response()->json($experience);
    }

    public function foreign_translation_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_foreign_translation_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.research.index') . '#ForeignTranslation')->with('success', 'Foreign Translation Details deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.research.index') . '#ForeignTranslation')->with('error', 'Failed to delete Foreign Translation Details.');
        }
    }

    // foreign translation end




    // honour and awards start

    public function honour_and_awards_store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name_of_the_award' => 'required',
            'name_of_the_awarding_body' => 'required',
            'award_category' => 'required',
            'date_of_award' => 'required',
            'level' => 'required',

        ]);

        // Check if a Honour And Awards with the same name and category already exists
        $exists = DB::table('employee_honour_and_awards_details')
            ->where('name_of_the_award', $request->name_of_the_award)
            ->where('name_of_the_awarding_body', $request->name_of_the_awarding_body)
            ->where('award_category', $request->award_category)
            ->where('date_of_award', $request->date_of_award)
            ->where('level', $request->level)

            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.research.index') . '#HonourAndAwards')->with('error', 'Honour And Awards already exists for this category.');
        }


        $data = [
            'name_of_the_award' => $request->name_of_the_award,
            'name_of_the_awarding_body'    => $request->name_of_the_awarding_body,
            'award_category' => $request->award_category,
            'date_of_award'       => $request->date_of_award,
            'level'       => $request->level,
            'remarks'       => $request->remarks,
            'employee_id'   => auth()->user()->id,
            'updated_at'    => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_honour_and_awards_details')->where('id', $request->id)->update($data);
            $message = 'Honour And Awards updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_honour_and_awards_details')->insert($data);
            $message = 'Honour And Awards added successfully.';
        }


        return redirect()->to(route('employee.research.index') . '#HonourAndAwards')->with('success', $message);
    }

    public function honour_and_awards_edit($id)
    {
        $experience = DB::table('employee_honour_and_awards_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$experience) {
            return redirect()->to(route('employee.research.index') . '#HonourAndAwards')->with('error', 'Honour And Awards not found.');
        }

        return response()->json($experience);
    }

    public function honour_and_awards_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_honour_and_awards_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.research.index') . '#HonourAndAwards')->with('success', 'Honour And Awards deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.research.index') . '#HonourAndAwards')->with('error', 'Failed to delete Honour And Awards.');
        }
    }

    // honour and awards end


    // other research activities start

    public function other_research_activities_store(Request $request)
    {
        // Validate the input
        $request->validate([
            'name_of_activity'     => 'required',
            'organizing_body'      => 'required',
            'collaborating_body'   => 'required',
            'date_of_activity'     => 'required',
            'no_of_participents'   => 'required',
        ]);

        // Check if an Other Research Activities record with the same details already exists
        $exists = DB::table('employee_other_research_activities_details')
            ->where('name_of_activity', $request->name_of_activity)
            ->where('organizing_body', $request->organizing_body)
            ->where('collaborating_body', $request->collaborating_body)
            ->where('date_of_activity', $request->date_of_activity)
            ->where('no_of_participents', $request->no_of_participents)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $request->id) // Exclude current record for update
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.research.index') . '#OtherResearchActivities')->with('error', 'Other Research Activities already exists with these details.');
        }

        $data = [
            'name_of_activity'    => $request->name_of_activity,
            'organizing_body'     => $request->organizing_body,
            'collaborating_body'  => $request->collaborating_body,
            'date_of_activity'    => $request->date_of_activity,
            'no_of_participents'  => $request->no_of_participents,
            'employee_id'         => auth()->user()->id,
            'updated_at'          => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_other_research_activities_details')->where('id', $request->id)->update($data);
            $message = 'Other Research Activities updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_other_research_activities_details')->insert($data);
            $message = 'Other Research Activities added successfully.';
        }

        return redirect()->to(route('employee.research.index') . '#OtherResearchActivities')->with('success', $message);
    }

    public function other_research_activities_edit($id)
    {
        $activity = DB::table('employee_other_research_activities_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$activity) {
            return redirect()->to(route('employee.research.index') . '#OtherResearchActivities')->with('error', 'Other Research Activities not found.');
        }

        return response()->json($activity);
    }

    public function other_research_activities_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_other_research_activities_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.research.index') . '#OtherResearchActivities')->with('success', 'Other Research Activities deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->to(route('employee.research.index') . '#OtherResearchActivities')->with('error', 'Failed to delete Other Research Activities.');
        }
    }

    // other research activities end




    // for organizational membership start

    public function for_organizational_membership_store(Request $request)
    {
        // Validate the input
        $request->validate([
            'name_of_the_professional_body' => 'required',
            'membership' => 'required',
            'start_date' => 'required',
            'end_date' => 'required',
            'amount' => 'required',
        ]);

        // Check if a For Organizational Membership record with the same details already exists
        $exists = DB::table('employee_for_organizational_membership_details')
            ->where('name_of_the_professional_body', $request->name_of_the_professional_body)
            ->where('membership', $request->membership)
            ->where('start_date', $request->start_date)
            ->where('end_date', $request->end_date)
            ->where('amount', $request->amount)
            ->where('employee_id', auth()->user()->id)
            ->when($request->id, function ($query) use ($request) {
                $query->where('id', '!=', $request->id); // Exclude current record for update
            })
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('error', 'For Organizational Membership already exists with these details.');
        }

        $data = [
            'name_of_the_professional_body' => $request->name_of_the_professional_body,
            'membership' => $request->membership,
            'start_date' => $request->start_date,
            'end_date' => $request->end_date,
            'amount' => $request->amount,
            'employee_id' => auth()->user()->id,
            'updated_at' => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_for_organizational_membership_details')->where('id', $request->id)->update($data);
            $message = 'For Organizational Membership updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_for_organizational_membership_details')->insert($data);
            $message = 'For Organizational Membership added successfully.';
        }

        return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('success', $message);
    }

    public function for_organizational_membership_edit($id)
    {
        $activity = DB::table('employee_for_organizational_membership_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$activity) {
            return response()->json(['error' => 'For Organizational Membership not found.'], 404);
        }

        return response()->json($activity);
    }

    public function for_organizational_membership_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_for_organizational_membership_details')->where('id', $id)->delete();
            DB::commit();
            return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('success', 'For Organizational Membership deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('error', 'Failed to delete For Organizational Membership.');
        }
    }

    // for organizational membership end




    // for publication start

    public function for_publication_store(Request $request)
    {
        // Validate the input
        $request->validate([
            'type' => 'required',
            'name_of_publication' => 'required',
            'name_of_the_journal' => 'required',
            'date' => 'required|date',
            'amount' => 'required',
        ]);

        // Check if a For Publication record with the same details already exists
        $exists = DB::table('employee_for_publication_details')
            ->where('type', $request->type)
            ->where('name_of_publication', $request->name_of_publication)
            ->where('name_of_the_journal', $request->name_of_the_journal)
            ->where('date', $request->date)
            ->where('amount', $request->amount)
            ->where('employee_id', auth()->user()->id)
            ->when($request->id, function ($query) use ($request) {
                $query->where('id', '!=', $request->id); // Exclude current record for update
            })
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('error', 'For Publication already exists with these details.');
        }

        $data = [
            'type' => $request->type,
            'name_of_publication' => $request->name_of_publication,
            'name_of_the_journal' => $request->name_of_the_journal,
            'date' => $request->date,
            'amount' => $request->amount,
            'employee_id' => auth()->user()->id,
            'updated_at' => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_for_publication_details')->where('id', $request->id)->update($data);
            $message = 'For Publication updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_for_publication_details')->insert($data);
            $message = 'For Publication added successfully.';
        }

        return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('success', $message);
    }

    public function for_publication_edit($id)
    {
        $activity = DB::table('employee_for_publication_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$activity) {
            return response()->json(['error' => 'For Publication not found.'], 404);
        }

        return response()->json($activity);
    }

    public function for_publication_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_for_publication_details')->where('id', $id)->delete();
            DB::commit();
            return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('success', 'For Publication deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('error', 'Failed to delete For Publication.');
        }
    }

    // for publication end




    // For Event start

    public function for_event_store(Request $request)
    {
        // Validate the input
        $request->validate([
            'type_of_activity' => 'required',
            'name_of_activity' => 'required',
            'place' => 'required',
            'start_date' => 'required',
            'end_date' => 'required',
            'amount' => 'required',
        ]);

        // Check if a For Event record with the same details already exists
        $exists = DB::table('employee_for_event_details')
            ->where('type_of_activity', $request->type_of_activity)
            ->where('name_of_activity', $request->name_of_activity)
            ->where('place', $request->place)
            ->where('start_date', $request->start_date)
            ->where('end_date', $request->end_date)
            ->where('amount', $request->amount)
            ->where('employee_id', auth()->user()->id)
            ->when($request->id, function ($query) use ($request) {
                $query->where('id', '!=', $request->id); // Exclude current record for update
            })
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('error', 'For Event already exists with these details.');
        }

        $data = [
            'type_of_activity' => $request->type_of_activity,
            'name_of_activity' => $request->name_of_activity,
            'place' => $request->place,
            'start_date' => $request->start_date,
            'end_date' => $request->end_date,
            'amount' => $request->amount,
            'employee_id' => auth()->user()->id,
            'updated_at' => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_for_event_details')->where('id', $request->id)->update($data);
            $message = 'For Event updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_for_event_details')->insert($data);
            $message = 'For Event added successfully.';
        }

        return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('success', $message);
    }

    public function for_event_edit($id)
    {
        $activity = DB::table('employee_for_event_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$activity) {
            return response()->json(['error' => 'For Event not found.'], 404);
        }

        return response()->json($activity);
    }

    public function for_event_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_for_event_details')->where('id', $id)->delete();
            DB::commit();
            return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('success', 'For Event deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->to(route('employee.research.index') . '#FinancialSupport')->with('error', 'Failed to delete For Event.');
        }
    }

    // For Event end



    // Seed Money For Research start

    public function seed_money_for_research_store(Request $request)
    {
        // Validate the input
        $request->validate([
            'amount' => 'required',
            'year' => 'required',
            'duration_of_grant' => 'required',

        ]);

        // Check if a Seed Money For Research record with the same details already exists
        $exists = DB::table('employee_seed_money_for_research_details')
            ->where('amount', $request->amount)
            ->where('year', $request->year)
            ->where('duration_of_grant', $request->duration_of_grant)

            ->where('employee_id', auth()->user()->id)
            ->when($request->id, function ($query) use ($request) {
                $query->where('id', '!=', $request->id); // Exclude current record for update
            })
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.research.index') . '#SeedMoneyForResearch')->with('error', 'Seed Money For Research already exists with these details.');
        }

        $data = [
            'amount' => $request->amount,
            'year' => $request->year,
            'duration_of_grant' => $request->duration_of_grant,

            'employee_id' => auth()->user()->id,
            'updated_at' => now(),
        ];

        if ($request->id) {
            // Update existing record
            DB::table('employee_seed_money_for_research_details')->where('id', $request->id)->update($data);
            $message = 'Seed Money For Research updated successfully.';
        } else {
            // Create new record
            $data['created_at'] = now();
            DB::table('employee_seed_money_for_research_details')->insert($data);
            $message = 'Seed Money For Research added successfully.';
        }

        return redirect()->to(route('employee.research.index') . '#SeedMoneyForResearch')->with('success', $message);
    }

    public function seed_money_for_research_edit($id)
    {
        $activity = DB::table('employee_seed_money_for_research_details')
            ->where('id', $id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$activity) {
            return response()->json(['error' => 'Seed Money For Research not found.'], 404);
        }

        return response()->json($activity);
    }

    public function seed_money_for_research_destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_seed_money_for_research_details')->where('id', $id)->delete();
            DB::commit();
            return redirect()->to(route('employee.research.index') . '#SeedMoneyForResearch')->with('success', 'Seed Money For Research deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->to(route('employee.research.index') . '#SeedMoneyForResearch')->with('error', 'Failed to delete Seed Money For Research.');
        }
    }

    // Seed Money For Research end


     // Consultancy Details start
     public function consultancy_details_store(Request $request)
     {
         // dd($request->all());
         // Validate the input
         $request->validate([
             'from_date' => 'required',
             'to_date' => 'nullable',
             'name_of_the_project' => 'required',
             'name_of_the_consulting_agency' => 'required',
             'revenue_generated' => 'required',

         ]);

         // Check if a Consultancy Details with the same name and category already exists
         $exists = DB::table('employee_consultancy_details_details')
            ->where('from_date', $request->from_date)
            ->where('to_date', $request->to_date)
             ->where('name_of_the_project', $request->name_of_the_project)
             ->where('name_of_the_consulting_agency', $request->name_of_the_consulting_agency)
             ->where('revenue_generated', $request->revenue_generated)
             ->where('employee_id', auth()->user()->id)
             ->where('id', '!=', $request->id) // Exclude current record for update
             ->exists();

         if ($exists) {
             return redirect()->to(route('employee.research.index') . '#ConsultancyDetails')->with('error', 'Consultancy Details already exists for this category.');
         }


         $data = [
             'from_date' => $request->from_date,
             'to_date'       => $request->to_date ?? 'Present Working',
             'name_of_the_project' => $request->name_of_the_project,
             'name_of_the_consulting_agency'    => $request->name_of_the_consulting_agency,
             'revenue_generated'    => $request->revenue_generated,
             'employee_id'   => auth()->user()->id,
             'updated_at'    => now(),
         ];

         if ($request->id) {
             // Update existing record
             DB::table('employee_consultancy_details_details')->where('id', $request->id)->update($data);
             $message = 'Consultancy Details updated successfully.';
         } else {
             // Create new record
             $data['created_at'] = now();
             DB::table('employee_consultancy_details_details')->insert($data);
             $message = 'Consultancy Details added successfully.';
         }


         return redirect()->to(route('employee.research.index') . '#ConsultancyDetails')->with('success', $message);
     }

     public function consultancy_details_edit($id)
     {
         $experience = DB::table('employee_consultancy_details_details')
             ->where('id', $id)
             ->where('employee_id', auth()->user()->id)
             ->first();

         if (!$experience) {
             return redirect()->to(route('employee.research.index') . '#ConsultancyDetails')->with('error', 'Consultancy Details not found.');
         }

         return response()->json($experience);
     }

     public function consultancy_details_destroy($id)
     {
         DB::beginTransaction();

         try {
             DB::table('employee_consultancy_details_details')->where('id', $id)->delete();

             DB::commit();

             return redirect()->to(route('employee.research.index') . '#ConsultancyDetails')->with('success', 'Consultancy Details deleted successfully.');
         } catch (\Exception $e) {
             DB::rollBack();

             return redirect()->to(route('employee.research.index') . '#ConsultancyDetails')->with('error', 'Failed to delete Consultancy Details.');
         }
     }
     // Consultancy Details end




}
