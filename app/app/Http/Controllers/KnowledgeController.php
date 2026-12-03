<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;


class KnowledgeController extends Controller
{

    public function index()
    {
        $colleges = DB::table('colleges')->get();
        $departments = DB::table('departments')->get();
        $designations = DB::table('designations')->get();
        $nature_of_employment = DB::table('statuses')->get();

        $employee_research_publication_details = DB::table('employee_research_publication_details')
            ->where('employee_research_publication_details.employee_id', auth()->user()->id)
            ->select(
                'employee_research_publication_details.*',
            )
            ->get();


        $employee_publications_other_then_journal_articles_details = DB::table('employee_publications_other_then_journal_articles_details')
            ->where('employee_publications_other_then_journal_articles_details.employee_id', auth()->user()->id)
            ->select(
                'employee_publications_other_then_journal_articles_details.*',
            )
            ->get();


        $employee_patent_details = DB::table('employee_patent_details')
            ->where('employee_patent_details.employee_id', auth()->user()->id)
            ->select(
                'employee_patent_details.*',
            )
            ->get();

        $employee_e_content_course_development_details = DB::table('employee_e_content_course_development_details')
            ->where('employee_e_content_course_development_details.employee_id', auth()->user()->id)
            ->select(
                'employee_e_content_course_development_details.*',
            )
            ->get();


        $employee_policy_document_details = DB::table('employee_policy_document_details')
            ->where('employee_policy_document_details.employee_id', auth()->user()->id)
            ->select(
                'employee_policy_document_details.*',
            )
            ->get();


        return view('process.knowledge', compact(
            'colleges',
            'departments',
            'designations',
            'nature_of_employment',
            'employee_research_publication_details',
            'employee_publications_other_then_journal_articles_details',
            'employee_patent_details',
            'employee_e_content_course_development_details',
            'employee_policy_document_details',
        ));
    }


    // research-publication start

    public function research_publication_store(Request $request)
    {
        $request->validate([
            'publication_type' => 'required',
            'published_year' => 'required',
            'article_name' => 'required',
            'publisher' => 'required',
            'journal_name' => 'required',
            'isbn_issn' => 'required',
            'research_status' => 'required',
            'published_on' => 'nullable',
            'supporting_document' => 'nullable',
        ]);

        $data = [
            'publication_type' => $request->publication_type,
            'published_year' => $request->published_year,
            'article_name' => $request->article_name,
            'publisher' => $request->publisher,
            'journal_name' => $request->journal_name,
            'digital_object_identifier' => $request->digital_object_identifier,
            'author' => $request->author,
            'no_of_authors' => $request->no_of_authors,
            'volume' => $request->volume,
            'total_no_of_pages' => $request->total_no_of_pages,
            'isbn_issn' => $request->isbn_issn,
            'refereed' => $request->refereed,
            'refereed_by' => $request->refereed == "Yes" ? $request->refereed_by : null, // ⭐ FIX
            'impact_factor' => $request->impact_factor,
            'impact_factor_date' => $request->impact_factor_date,
            'impact_factor_agency' => $request->impact_factor_agency,
            'keywords' => $request->keywords,
            'author_name' => $request->author_name,
            'research_status' => $request->research_status,
            'remarks' => $request->remarks,
            'employee_id' => auth()->id(),
            'updated_at' => now(),
        ];

        // ⭐ Reset all fields (avoid old values)
        $data['date_of_communication'] = null;
        $data['date_of_acceptance'] = null;
        $data['published_on'] = null;
        $data['exact_online_publish_date_available'] = null;
        $data['url'] = null;
        $data['published_date_online'] = null;
        $data['online_published_month_year'] = null;
        $data['print_date'] = null;

        // ⭐ Logic based on research_status
        if ($request->research_status == "Communicated") {

            $data['date_of_communication'] = $request->date_of_communication;
        } elseif ($request->research_status == "Accepted Only") {

            $data['date_of_acceptance'] = $request->date_of_acceptance;
        } elseif ($request->research_status == "Accepted & Published") {

            $data['date_of_acceptance'] = $request->date_of_acceptance;
            $data['published_on'] = $request->published_on;

            // ⭐ PUBLISHED ON logic
            if ($request->published_on == "Online") {

                $data['exact_online_publish_date_available'] = $request->exact_online_publish_date_available;

                if ($request->exact_online_publish_date_available == "Yes") {
                    $data['url'] = $request->url;
                    $data['published_date_online'] = $request->published_date_online;
                } else {
                    $data['url'] = $request->url;
                    $data['online_published_month_year'] = $request->online_published_month_year;
                }
            } elseif ($request->published_on == "Print") {

                $data['print_date'] = $request->print_date;
            } elseif ($request->published_on == "Both") {

                $data['print_date'] = $request->print_date;
                $data['exact_online_publish_date_available'] = $request->exact_online_publish_date_available;

                if ($request->exact_online_publish_date_available == "Yes") {
                    $data['url'] = $request->url;
                    $data['published_date_online'] = $request->published_date_online;
                } else {
                    $data['url'] = $request->url;
                    $data['online_published_month_year'] = $request->online_published_month_year;
                }
            }
        }


        /* ------------------------------
            FILE UPLOAD (PUBLIC PATH)
        ------------------------------ */
        if ($request->hasFile('supporting_document')) {

            // Delete old if exists
            if ($request->id) {
                $old = DB::table('employee_research_publication_details')
                    ->where('id', $request->id)
                    ->value('supporting_document');

                if ($old && file_exists(public_path($old))) {
                    unlink(public_path($old));
                }
            }

            // Directory
            $dir = 'research_publication_documents';
            if (!file_exists(public_path($dir))) {
                mkdir(public_path($dir), 0777, true);
            }

            // Upload
            $file = $request->file('supporting_document');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path($dir), $filename);

            $data['supporting_document'] = $dir . '/' . $filename;
        }

        // Keep old file if not replaced
        if ($request->id && !$request->hasFile('supporting_document')) {
            $data['supporting_document'] = DB::table('employee_research_publication_details')
                ->where('id', $request->id)
                ->value('supporting_document');
        }

        /* ------------------------------
            INSERT / UPDATE
        ------------------------------ */
        if ($request->id) {
            DB::table('employee_research_publication_details')
                ->where('id', $request->id)
                ->update($data);

            $msg = "Research Publication updated successfully.";
        } else {
            $data['created_at'] = now();
            DB::table('employee_research_publication_details')->insert($data);

            $msg = "Research Publication added successfully.";
        }

        return redirect()
            ->to(route('employee.knowledge.index') . '#ResearchPublication')
            ->with('success', $msg);
    }

    public function research_publication_edit($id)
    {
        $data = DB::table('employee_research_publication_details')
            ->where('id', $id)
            ->where('employee_id', auth()->id())
            ->first();

        return response()->json($data);
    }

    public function research_publication_destroy($id)
    {
        DB::beginTransaction();
        try {
            $doc = DB::table('employee_research_publication_details')
                ->where('id', $id)
                ->value('supporting_document');

            if ($doc && file_exists(public_path($doc))) {
                unlink(public_path($doc));
            }

            DB::table('employee_research_publication_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()
                ->to(route('employee.knowledge.index') . '#ResearchPublication')
                ->with('success', 'Research Publication deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()
                ->to(route('employee.knowledge.index') . '#ResearchPublication')
                ->with('error', 'Failed to delete Research Publication.');
        }
    }

    // research-publication end


    // publications-other-then-journal-articles start

    public function publications_other_then_journal_articles_store(Request $request)
    {
        $request->validate([
            'type_of_publication' => 'required',
            'title_of_publication' => 'required',
            'publisher' => 'required',

            'isbn_issn' => 'required',
            'research_status' => 'required',
            'published_on' => 'nullable',
            'supporting_document' => 'nullable',
        ]);

        $data = [
            'type_of_publication' => $request->type_of_publication,
            'title_of_publication' => $request->title_of_publication,
            'publisher' => $request->publisher,
            'book_name' => $request->book_name,
            'total_no_of_pages' => $request->total_no_of_pages,
            'role_in_publication' => $request->role_in_publication,
            'no_of_authors' => $request->no_of_authors,
            'editor_name' => $request->editor_name,
            'isbn_issn' => $request->isbn_issn,
            'impact_factor' => $request->impact_factor,
            'impact_factor_date' => $request->impact_factor_date,
            'impact_factor_agency' => $request->impact_factor_agency,
            'imprint' => $request->imprint,

            'research_status' => $request->research_status,
            'digital_object_identifier' => $request->digital_object_identifier,
            'remarks' => $request->remarks,
            'employee_id' => auth()->id(),
            'updated_at' => now(),
        ];

        // ⭐ Reset all fields (avoid old values)
        $data['date_of_communication'] = null;
        $data['date_of_acceptance'] = null;
        $data['published_on'] = null;
        $data['exact_online_publish_date_available'] = null;
        $data['url'] = null;
        $data['published_date_online'] = null;
        $data['online_published_month_year'] = null;
        $data['print_date'] = null;

        // ⭐ Logic based on research_status
        if ($request->research_status == "Communicated") {

            $data['date_of_communication'] = $request->date_of_communication;
        } elseif ($request->research_status == "Accepted Only") {

            $data['date_of_acceptance'] = $request->date_of_acceptance;
        } elseif ($request->research_status == "Accepted & Published") {

            $data['date_of_acceptance'] = $request->date_of_acceptance;
            $data['published_on'] = $request->published_on;

            // ⭐ PUBLISHED ON logic
            if ($request->published_on == "Online") {

                $data['exact_online_publish_date_available'] = $request->exact_online_publish_date_available;

                if ($request->exact_online_publish_date_available == "Yes") {
                    $data['url'] = $request->url;
                    $data['published_date_online'] = $request->published_date_online;
                } else {
                    $data['url'] = $request->url;
                    $data['online_published_month_year'] = $request->online_published_month_year;
                }
            } elseif ($request->published_on == "Print") {

                $data['print_date'] = $request->print_date;
            } elseif ($request->published_on == "Both") {

                $data['print_date'] = $request->print_date;
                $data['exact_online_publish_date_available'] = $request->exact_online_publish_date_available;

                if ($request->exact_online_publish_date_available == "Yes") {
                    $data['url'] = $request->url;
                    $data['published_date_online'] = $request->published_date_online;
                } else {
                    $data['url'] = $request->url;
                    $data['online_published_month_year'] = $request->online_published_month_year;
                }
            }
        }


        /* ------------------------------
            FILE UPLOAD (PUBLIC PATH)
        ------------------------------ */
        if ($request->hasFile('supporting_document')) {

            // Delete old if exists
            if ($request->id) {
                $old = DB::table('employee_publications_other_then_journal_articles_details')
                    ->where('id', $request->id)
                    ->value('supporting_document');

                if ($old && file_exists(public_path($old))) {
                    unlink(public_path($old));
                }
            }

            // Directory
            $dir = 'publications_other_then_journal_articles_documents';
            if (!file_exists(public_path($dir))) {
                mkdir(public_path($dir), 0777, true);
            }

            // Upload
            $file = $request->file('supporting_document');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path($dir), $filename);

            $data['supporting_document'] = $dir . '/' . $filename;
        }

        // Keep old file if not replaced
        if ($request->id && !$request->hasFile('supporting_document')) {
            $data['supporting_document'] = DB::table('employee_publications_other_then_journal_articles_details')
                ->where('id', $request->id)
                ->value('supporting_document');
        }

        /* ------------------------------
            INSERT / UPDATE
        ------------------------------ */
        if ($request->id) {
            DB::table('employee_publications_other_then_journal_articles_details')
                ->where('id', $request->id)
                ->update($data);

            $msg = "Publications other then Journal Articles updated successfully.";
        } else {
            $data['created_at'] = now();
            DB::table('employee_publications_other_then_journal_articles_details')->insert($data);

            $msg = "Publications other then Journal Articles added successfully.";
        }

        return redirect()
            ->to(route('employee.knowledge.index') . '#PublicationsotherthenJournalArticles')
            ->with('success', $msg);
    }

    public function publications_other_then_journal_articles_edit($id)
    {
        $data = DB::table('employee_publications_other_then_journal_articles_details')
            ->where('id', $id)
            ->where('employee_id', auth()->id())
            ->first();

        return response()->json($data);
    }

    public function publications_other_then_journal_articles_destroy($id)
    {
        DB::beginTransaction();
        try {
            $doc = DB::table('employee_publications_other_then_journal_articles_details')
                ->where('id', $id)
                ->value('supporting_document');

            if ($doc && file_exists(public_path($doc))) {
                unlink(public_path($doc));
            }

            DB::table('employee_publications_other_then_journal_articles_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()
                ->to(route('employee.knowledge.index') . '#PublicationsotherthenJournalArticles')
                ->with('success', 'Publications other then Journal Articles deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()
                ->to(route('employee.knowledge.index') . '#PublicationsotherthenJournalArticles')
                ->with('error', 'Failed to delete Publications other then Journal Articles.');
        }
    }

    // publications-other-then-journal-articles end


    // patent-details start

    public function patent_details_store(Request $request)
    {
        $request->validate([

            'name_of_applicant' => 'required',
            'name_of_inventor' => 'required',
            'patent_title' => 'required',
            'patent_description' => 'nullable',
            'level_of_patent' => 'required',
            'patent_agency' => 'nullable',
            'patent_number' => 'required',
            'patent_status' => 'required',
            'date_of_award' => 'nullable',
            'date_of_filing_of_application' => 'nullable',
            'publication_date' => 'nullable',
            'fund' => 'nullable',
            'supporting_document' => 'nullable',

        ]);

        // Check if a Patent Details record with the same details already exists
        $exists = DB::table('employee_patent_details')
            ->where('name_of_applicant', $request->name_of_applicant)
            ->where('name_of_inventor', $request->name_of_inventor)
            ->where('patent_title', $request->patent_title)
            ->where('patent_description', $request->patent_description)
            ->where('level_of_patent', $request->level_of_patent)
            ->where('patent_agency', $request->patent_agency)
            ->where('patent_number', $request->patent_number)
            ->where('patent_status', $request->patent_status)
            ->where('date_of_award', $request->date_of_award)
            ->where('date_of_filing_of_application', $request->date_of_filing_of_application)
            ->where('publication_date', $request->publication_date)
            ->where('employee_id', auth()->user()->id)
            ->when($request->id, function ($query) use ($request) {
                $query->where('id', '!=', $request->id); // Exclude current record for update
            })
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.knowledge.index') . '#PatentDetails')->with('error', 'Patent Details already exists with these details.');
        }

        $data = [
            'name_of_applicant' => $request->name_of_applicant,
            'name_of_inventor' => $request->name_of_inventor,
            'patent_title' => $request->patent_title,
            'patent_description' => $request->patent_description,
            'level_of_patent' => $request->level_of_patent,
            'patent_agency' => $request->patent_agency,
            'patent_number' => $request->patent_number,
            'patent_status' => $request->patent_status,
            'date_of_award' => $request->date_of_award,
            'date_of_filing_of_application' => $request->date_of_filing_of_application,
            'publication_date' => $request->publication_date,
            'fund' => $request->fund,
            'employee_id' => auth()->id(),
            'updated_at' => now(),
        ];

        /* ------------------------------
            FILE UPLOAD (PUBLIC PATH)
        ------------------------------ */
        if ($request->hasFile('supporting_document')) {

            // Delete old if exists
            if ($request->id) {
                $old = DB::table('employee_patent_details')->where('id', $request->id)->value('supporting_document');

                if ($old && file_exists(public_path($old))) {
                    unlink(public_path($old));
                }
            }

            // Directory
            $dir = 'publications_patent_details_documents';
            if (!file_exists(public_path($dir))) {
                mkdir(public_path($dir), 0777, true);
            }

            // Upload
            $file = $request->file('supporting_document');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path($dir), $filename);

            $data['supporting_document'] = $dir . '/' . $filename;
        }

        // Keep old file if not replaced
        if ($request->id && !$request->hasFile('supporting_document')) {
            $data['supporting_document'] = DB::table('employee_patent_details')->where('id', $request->id)->value('supporting_document');
        }

        /* ------------------------------
            INSERT / UPDATE
        ------------------------------ */
        if ($request->id) {
            DB::table('employee_patent_details')->where('id', $request->id)->update($data);

            $msg = "Patent Details updated successfully.";
        } else {
            $data['created_at'] = now();
            DB::table('employee_patent_details')->insert($data);

            $msg = "Patent Details added successfully.";
        }

        return redirect()->to(route('employee.knowledge.index') . '#PatentDetails')->with('success', $msg);
    }

    public function patent_details_edit($id)
    {
        $data = DB::table('employee_patent_details')
            ->where('id', $id)
            ->where('employee_id', auth()->id())
            ->first();

        return response()->json($data);
    }

    public function patent_details_destroy($id)
    {
        DB::beginTransaction();
        try {
            $doc = DB::table('employee_patent_details')
                ->where('id', $id)
                ->value('supporting_document');

            if ($doc && file_exists(public_path($doc))) {
                unlink(public_path($doc));
            }

            DB::table('employee_patent_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.knowledge.index') . '#PatentDetails')->with('success', 'Patent Details deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->to(route('employee.knowledge.index') . '#PatentDetails')->with('error', 'Failed to delete Patent Details.');
        }
    }

    // patent-details end


    // e-content-course-development start

    public function e_content_course_development_store(Request $request)
    {
        $request->validate([
            'type' => 'required',
            'other_type' => 'nullable',
            'name_of_the_module_course' => 'required',

            'platform_organization' => 'required',
            'other_platform' => 'nullable',
            'date_of_launch' => 'required',
            'level' => 'nullable',
            'link_of_resource_developed' => 'nullable',
            'supporting_document' => 'nullable',
        ]);

        // Check if a E-Content / Course Development record with the same details already exists
        $exists = DB::table('employee_e_content_course_development_details')
            ->where('type', $request->type)
            ->where('other_type', $request->other_type)
            ->where('name_of_the_module_course', $request->name_of_the_module_course)
            ->where('platform_organization', $request->platform_organization)
            ->where('other_platform', $request->other_platform)
            ->where('date_of_launch', $request->date_of_launch)
            ->where('level', $request->level)
            ->where('link_of_resource_developed', $request->link_of_resource_developed)
            ->where('employee_id', auth()->user()->id)
            ->when($request->id, function ($query) use ($request) {
                $query->where('id', '!=', $request->id); // Exclude current record for update
            })
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.knowledge.index') . '#EContentCourseDevelopment')->with('error', 'E-Content / Course Development already exists with these details.');
        }

        $data = [
            'type' => $request->type,
            'other_type' => $request->other_type,
            'name_of_the_module_course' => $request->name_of_the_module_course,
            'platform_organization' => $request->platform_organization,
            'other_platform' => $request->other_platform,
            'date_of_launch' => $request->date_of_launch,
            'level' => $request->level,
            'link_of_resource_developed' => $request->link_of_resource_developed,
            'employee_id' => auth()->id(),
            'updated_at' => now(),
        ];

        /* ------------------------------
            FILE UPLOAD (PUBLIC PATH)
        ------------------------------ */
        if ($request->hasFile('supporting_document')) {

            // Delete old if exists
            if ($request->id) {
                $old = DB::table('employee_e_content_course_development_details')->where('id', $request->id)->value('supporting_document');

                if ($old && file_exists(public_path($old))) {
                    unlink(public_path($old));
                }
            }

            // Directory
            $dir = 'e_content_course_development_details_documents';
            if (!file_exists(public_path($dir))) {
                mkdir(public_path($dir), 0777, true);
            }

            // Upload
            $file = $request->file('supporting_document');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path($dir), $filename);

            $data['supporting_document'] = $dir . '/' . $filename;
        }

        // Keep old file if not replaced
        if ($request->id && !$request->hasFile('supporting_document')) {
            $data['supporting_document'] = DB::table('employee_e_content_course_development_details')->where('id', $request->id)->value('supporting_document');
        }

        /* ------------------------------
            INSERT / UPDATE
        ------------------------------ */
        if ($request->id) {
            DB::table('employee_e_content_course_development_details')->where('id', $request->id)->update($data);

            $msg = "E-Content / Course Development updated successfully.";
        } else {
            $data['created_at'] = now();
            DB::table('employee_e_content_course_development_details')->insert($data);

            $msg = "E-Content / Course Development added successfully.";
        }

        return redirect()->to(route('employee.knowledge.index') . '#EContentCourseDevelopment')->with('success', $msg);
    }

    public function e_content_course_development_edit($id)
    {
        $data = DB::table('employee_e_content_course_development_details')
            ->where('id', $id)
            ->where('employee_id', auth()->id())
            ->first();

        return response()->json($data);
    }

    public function e_content_course_development_destroy($id)
    {
        DB::beginTransaction();
        try {
            $doc = DB::table('employee_e_content_course_development_details')
                ->where('id', $id)
                ->value('supporting_document');

            if ($doc && file_exists(public_path($doc))) {
                unlink(public_path($doc));
            }

            DB::table('employee_e_content_course_development_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.knowledge.index') . '#EContentCourseDevelopment')->with('success', 'E-Content / Course Development deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->to(route('employee.knowledge.index') . '#EContentCourseDevelopment')->with('error', 'Failed to delete E-Content / Course Development.');
        }
    }

    // e-content-course-development end


    // policy-document start

    public function policy_document_store(Request $request)
    {
        $request->validate([
            'description' => 'required',
            'level' => 'required',
            'other_level' => 'nullable',

            'submission_date' => 'required',
            'supporting_document' => 'nullable',
        ]);

        // Check if a Policy Document record with the same details already exists
        $exists = DB::table('employee_policy_document_details')
            ->where('description', $request->description)
            ->where('level', $request->level)
            ->where('other_level', $request->other_level)
            ->where('submission_date', $request->submission_date)
            ->where('employee_id', auth()->user()->id)
            ->when($request->id, function ($query) use ($request) {
                $query->where('id', '!=', $request->id); // Exclude current record for update
            })
            ->exists();

        if ($exists) {
            return redirect()->to(route('employee.knowledge.index') . '#Policydocument')->with('error', 'Policy Document already exists with these details.');
        }

        $data = [
            'description' => $request->description,
            'level' => $request->level,
            'other_level' => $request->other_level,
            'submission_date' => $request->submission_date,
            'employee_id' => auth()->id(),
            'updated_at' => now(),
        ];

        /* ------------------------------
            FILE UPLOAD (PUBLIC PATH)
        ------------------------------ */
        if ($request->hasFile('supporting_document')) {

            // Delete old if exists
            if ($request->id) {
                $old = DB::table('employee_policy_document_details')->where('id', $request->id)->value('supporting_document');

                if ($old && file_exists(public_path($old))) {
                    unlink(public_path($old));
                }
            }

            // Directory
            $dir = 'policy_documents_details_documents';
            if (!file_exists(public_path($dir))) {
                mkdir(public_path($dir), 0777, true);
            }

            // Upload
            $file = $request->file('supporting_document');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path($dir), $filename);

            $data['supporting_document'] = $dir . '/' . $filename;
        }

        // Keep old file if not replaced
        if ($request->id && !$request->hasFile('supporting_document')) {
            $data['supporting_document'] = DB::table('employee_policy_document_details')->where('id', $request->id)->value('supporting_document');
        }

        /* ------------------------------
            INSERT / UPDATE
        ------------------------------ */
        if ($request->id) {
            DB::table('employee_policy_document_details')->where('id', $request->id)->update($data);

            $msg = "Policy Document updated successfully.";
        } else {
            $data['created_at'] = now();
            DB::table('employee_policy_document_details')->insert($data);

            $msg = "Policy Document added successfully.";
        }

        return redirect()->to(route('employee.knowledge.index') . '#Policydocument')->with('success', $msg);
    }

    public function policy_document_edit($id)
    {
        $data = DB::table('employee_policy_document_details')
            ->where('id', $id)
            ->where('employee_id', auth()->id())
            ->first();

        return response()->json($data);
    }

    public function policy_document_destroy($id)
    {
        DB::beginTransaction();
        try {
            $doc = DB::table('employee_policy_document_details')
                ->where('id', $id)
                ->value('supporting_document');

            if ($doc && file_exists(public_path($doc))) {
                unlink(public_path($doc));
            }

            DB::table('employee_policy_document_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->to(route('employee.knowledge.index') . '#Policydocument')->with('success', 'Policy Document deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->to(route('employee.knowledge.index') . '#Policydocument')->with('error', 'Failed to delete Policy Document.');
        }
    }

    // policy-document end


}
