<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeQualificaiton;
use App\Models\EmployeeWorkExperience;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;

class PersonalDetailsController extends Controller
{

    public function index()
    {
        $employee = DB::table('employees')
            ->leftJoin('employee_address', 'employees.id', '=', 'employee_address.employee_id')
            ->leftJoin('religion', 'employees.religion_id', '=', 'religion.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')

            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')

            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')

            ->leftJoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftJoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->select(
                'employees.*',
                'employee_address.*',
                'religion.name as religion_name',
                'name_prefixes.prefix_name as prefix_name',

                'departments.department_name',
                'designations.designation_name',
                'category.name as category_name',

                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',

                'subcategory.name as subcategory_name',
            )
            ->where('employees.id', auth()->user()->id)
            ->first();

        if (!$employee) {
            $employee = DB::table('employees')->where('id', auth()->user()->id)->first();
        }

        $salary_basics = DB::table('employees')
            ->leftJoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftJoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftJoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->select(
                'gradepayvalues.gradepayvalue_name',
                'gradepayvalues.gis',
                'gradepays.grade_pay_band',
                'gradepays.grade_pay_name',
                'salary_basics.basic_salary',
                'salary_basics.created_at',
                'salary_basics.updated_at',
                DB::raw('COALESCE(salary_basics.updated_at, salary_basics.created_at) as effective_date') // 👈 नया field
            )
            ->where('employees.id', auth()->user()->id)
            ->orderByRaw('COALESCE(salary_basics.updated_at, salary_basics.created_at) DESC') // 👈 latest के लिए
            ->first();


        // dd($employee);

        $dob = [
            'day' => '',
            'month' => '',
            'year' => ''
        ];

        if ($employee && $employee->date_of_birth) {
            $parts = explode('-', $employee->date_of_birth);
            $dob['year'] = $parts[0] ?? '';
            $dob['month'] = $parts[1] ?? '';
            $dob['day'] = $parts[2] ?? '';
        }

        return view('process.Personal_details', compact('employee', 'dob', 'salary_basics'));
    }

    public function qualifications()
    {
        $qualifications = DB::table('employee_qualificaitons')
            ->leftJoin('qualification_education_levels', 'employee_qualificaitons.education_level_id', '=', 'qualification_education_levels.id')
            ->leftJoin('qualification_skills', 'employee_qualificaitons.general_skill_id', '=', 'qualification_skills.id')
            ->where('employee_qualificaitons.employee_id', auth()->user()->id)
            ->select(
                'employee_qualificaitons.*',
                'qualification_education_levels.name as education_level_name',
                'qualification_skills.name as general_skill_name'
            )
            ->orderBy('employee_qualificaitons.id', 'desc')
            ->get();

        $education_levels = DB::table('qualification_education_levels')->get();
        $general_skills = DB::table('qualification_skills')->get();

        return view('process.qualifications', compact('qualifications', 'education_levels', 'general_skills'));
    }

    public function qualificationsStore(Request $request)
    {
        $request->validate([
            'education_level_id'     => 'required',
            'institution_name'       => 'required',
            'board'                  => 'required',
            'passing_year'           => 'required|numeric',
            'marks'                  => 'required',
            'status'                 => 'required',
            'mode_of_education'      => 'required',
            'qualification_document' => 'nullable|file|mimes:pdf,jpg,jpeg,png,doc,docx|max:10240',
        ]);

        $logged_user = auth()->user();
        $isAdmin = ($logged_user->role_users_id == 1);

        $data = [
            'employee_id'            => $logged_user->id,
            'education_level_id'     => $request->education_level_id,
            'institution_name'       => $request->institution_name,
            'board'                  => $request->board,
            'passing_year'           => $request->passing_year,
            'marks'                  => $request->marks,
            'status'                 => $request->status,
            'mode_of_education'      => $request->mode_of_education,
            'general_skill_id'       => $request->general_skill_id ?: null,
            'description'            => $request->description,
            'degree_certificate_no'  => $request->degree_certificate_no,
            'date_of_registration'   => $request->date_of_registration ?: null,
            'date_of_submission'     => $request->date_of_submission ?: null,
            'date_of_award'          => $request->date_of_award ?: null,
            'title'                  => $request->title,
            'for_approval'           => 1,
            'approval_status'        => $isAdmin ? 1 : 2,
        ];

        if ($request->hasFile('qualification_document')) {
            $destinationPath = public_path('uploads/qualifications');
            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0777, true);
            }
            $file = $request->file('qualification_document');
            $fileName = time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '', $file->getClientOriginalName());
            $file->move($destinationPath, $fileName);
            $data['qualification_document'] = $fileName;
        }

        EmployeeQualificaiton::create($data);

        return redirect()->route('Educational.qualifications')->with('success', 'Educational Qualification added successfully.' . (!$isAdmin ? ' It has been submitted for admin approval.' : ''));
    }

    public function qualificationsEdit($id)
    {
        $logged_user = auth()->user();
        $query = EmployeeQualificaiton::where('id', $id);
        if ($logged_user->role_users_id != 1) {
            $query->where('employee_id', $logged_user->id);
        }
        $qualification = $query->first();

        if (!$qualification) {
            return response()->json(['error' => 'Qualification not found'], 404);
        }

        return response()->json(['data' => $qualification]);
    }

    public function qualificationsUpdate(Request $request)
    {
        $id = $request->hidden_id ?: $request->id;
        $logged_user = auth()->user();
        $isAdmin = ($logged_user->role_users_id == 1);

        $query = EmployeeQualificaiton::where('id', $id);
        if (!$isAdmin) {
            $query->where('employee_id', $logged_user->id);
        }
        $qualification = $query->first();

        if (!$qualification) {
            return redirect()->back()->with('error', 'Qualification record not found or unauthorized.');
        }

        $request->validate([
            'education_level_id'     => 'required',
            'institution_name'       => 'required',
            'board'                  => 'required',
            'passing_year'           => 'required|numeric',
            'marks'                  => 'required',
            'status'                 => 'required',
            'mode_of_education'      => 'required',
            'qualification_document' => 'nullable|file|mimes:pdf,jpg,jpeg,png,doc,docx|max:10240',
        ]);

        $data = [
            'education_level_id'     => $request->education_level_id,
            'institution_name'       => $request->institution_name,
            'board'                  => $request->board,
            'passing_year'           => $request->passing_year,
            'marks'                  => $request->marks,
            'status'                 => $request->status,
            'mode_of_education'      => $request->mode_of_education,
            'general_skill_id'       => $request->general_skill_id ?: null,
            'description'            => $request->description,
            'degree_certificate_no'  => $request->degree_certificate_no,
            'date_of_registration'   => $request->date_of_registration ?: null,
            'date_of_submission'     => $request->date_of_submission ?: null,
            'date_of_award'          => $request->date_of_award ?: null,
            'title'                  => $request->title,
            'for_approval'           => 1,
            'approval_status'        => $isAdmin ? ($request->approval_status ?? 1) : 2,
        ];

        if ($request->hasFile('qualification_document')) {
            $destinationPath = public_path('uploads/qualifications');
            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0777, true);
            }
            if (!empty($qualification->qualification_document) && file_exists($destinationPath . '/' . $qualification->qualification_document)) {
                @unlink($destinationPath . '/' . $qualification->qualification_document);
            }
            $file = $request->file('qualification_document');
            $fileName = time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '', $file->getClientOriginalName());
            $file->move($destinationPath, $fileName);
            $data['qualification_document'] = $fileName;
        }

        $qualification->update($data);

        return redirect()->route('Educational.qualifications')->with('success', 'Educational Qualification updated successfully.' . (!$isAdmin ? ' It has been submitted for admin approval.' : ''));
    }

    public function qualificationsDestroy($id)
    {
        $logged_user = auth()->user();
        $isAdmin = ($logged_user->role_users_id == 1);

        $query = EmployeeQualificaiton::where('id', $id);
        if (!$isAdmin) {
            $query->where('employee_id', $logged_user->id);
        }
        $qualification = $query->first();

        if ($qualification) {
            if (!empty($qualification->qualification_document)) {
                $filePath = public_path('uploads/qualifications/' . $qualification->qualification_document);
                if (file_exists($filePath) && is_file($filePath)) {
                    @unlink($filePath);
                }
            }
            $qualification->delete();

            if (request()->ajax()) {
                return response()->json(['success' => 'Educational Qualification deleted successfully.']);
            }
            return redirect()->route('Educational.qualifications')->with('success', 'Educational Qualification deleted successfully.');
        }

        if (request()->ajax()) {
            return response()->json(['error' => 'Qualification not found or unauthorized.'], 404);
        }
        return redirect()->route('Educational.qualifications')->with('error', 'Qualification not found or unauthorized.');
    }

    public function PresentPosition()
    {
        $PresentPosition = DB::table('employees')
            ->join('designations', 'employees.designation_id', '=', 'designations.id')
            ->join('colleges', 'employees.college_id', '=', 'colleges.id')
            ->join('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->join('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->join('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->where('employees.id', auth()->user()->id)
            ->select(
                'employees.*',
                'designations.designation_name',
                'colleges.name as college_name',
                'gradepays.grade_pay_level',
                'gradepays.grade_pay_band',
                'gradepayvalues.gradepayvalue_name'
            )
            ->get();
        // dd($PresentPosition);

        $disciplines = DB::table('disciplines')->get();

        $data = DB::table('employee_specialization')->where('employee_id',auth()->user()->id)->first();

        $selected_ids = $data ? explode(',', $data->discipline_id) : [];

        $disciplines_data = [];

        if ($data) {
            $disciplines_data = DB::table('disciplines')
                ->whereIn('id', $selected_ids)
                ->get();
        }

        $teaching_experience = DB::table('employee_teaching_experience')->where('employee_id',auth()->user()->id)->first();

        return view('process.PresentPosition', compact('PresentPosition', 'disciplines', 'disciplines_data', 'selected_ids','teaching_experience'));
    }

    public function EmployeeServices()
    {
        $service_data = DB::table('employees')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('disciplines', 'employees.discipline', '=', 'disciplines.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')

            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')


            ->leftjoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftjoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftjoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->where('employees.id', auth()->user()->id)
            ->select(
                'employees.*',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'designations.designation_name',
                'gradepays.grade_pay_level',
                'gradepays.grade_pay_band',
                'gradepayvalues.gradepayvalue_name',
                'users.profile_photo',
                'disciplines.discipline_name',
                'statuses.status_title',
                'employee_types.name as employee_type_name',
                'category.name as category_name',
                'subcategory.name as subcategory_name',

            )
            ->first();
        // dd($service_data);



        return view('process.services', compact('service_data'));
    }

    public function EmployeeDocuments()
    {
        $documents_data = DB::table('employees')
            ->leftjoin('users', 'employees.id', '=', 'users.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('disciplines', 'employees.discipline', '=', 'disciplines.id')
            ->leftjoin('statuses', 'employees.status_id', '=', 'statuses.id')
            ->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

            ->leftJoin('employee_certificate_attests', 'employees.id', '=', 'employee_certificate_attests.employee_id')
            ->leftJoin('category', 'employee_certificate_attests.category_id', '=', 'category.id')

            ->leftJoin('subcategory', 'employee_certificate_attests.sub_category_id', '=', 'subcategory.id')


            ->leftjoin('salary_basics', 'employees.id', '=', 'salary_basics.employee_id')
            ->leftjoin('gradepays', 'salary_basics.grade_pay_id', '=', 'gradepays.id')
            ->leftjoin('gradepayvalues', 'salary_basics.gradepayvalue_id', '=', 'gradepayvalues.id')
            ->where('employees.id', auth()->user()->id)
            ->select(
                'employees.*',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',
                'designations.designation_name',
                'gradepays.grade_pay_level',
                'gradepays.grade_pay_band',
                'gradepayvalues.gradepayvalue_name',
                'users.profile_photo',
                'disciplines.discipline_name',
                'statuses.status_title',
                'employee_types.name as employee_type_name',
                'category.name as category_name',
                'subcategory.name as subcategory_name',

                'employee_certificate_attests.category_file',
                'employee_certificate_attests.sub_category_file',

            )
            ->first();
        // dd($documents_data);



        return view('process.documents', compact('documents_data'));
    }

    public function Publications()
    {
        $publications_employee = DB::table('publications_employee')
            ->where('user_id', auth()->user()->id)
            ->get();

        return view('process.Publications', compact('publications_employee'));
    }

    public function PublicationsStore(Request $request)
    {
        // dd($request->all());

        $request->validate([
            'Publications' => 'required',
            'No_of_books' => 'required',
            'status' => 'required'
        ]);


        $Publications = DB::table('publications_employee')->insert([
            'publications' => $request->Publications,
            'no_of_books' => $request->No_of_books,
            'status' => $request->status,
            'user_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('Publication.Publications')->with('success', 'Publications added successfully.');
    }

    public function Publicationsedit($id)
    {
        if (request()->ajax()) {
            $publication = DB::table('publications_employee')
                ->where('id', $id)
                ->where('user_id', auth()->user()->id)
                ->first();

            return response()->json(['data' => $publication]);
        }

        abort(404);
    }


    public function PublicationsUpdate(Request $request)
    {
        // dd($request->all());
        $request->validate([
            'publications_edit' => 'required',
            'No_of_books_edit' => 'required',
            'status_edit' => 'required'
        ]);

        DB::table('publications_employee')
            ->where('id', $request->id)
            ->where('user_id', auth()->user()->id)
            ->update([
                'publications' => $request->publications_edit,
                'no_of_books' => $request->No_of_books_edit,
                'status' => $request->status_edit,
            ]);

        return redirect()->back()->with('success', 'Publications updated successfully.');
    }

    public function PublicationsDestroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('publications_employee')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('Publication.Publications')->with('success', 'Publication deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('Publication.Publications')->with('error', 'Failed to delete Publication.');
        }
    }

    // details
    public function DetailStore(Request $request)
    {
        $request->validate([
            'title_page' => 'required',
            'type_book' => 'required',
            'publisher_isbn' => 'required',
            'co_authors' => 'required',
            'main_author' => 'required',
            'self_assessed' => 'required',
            'proof' => 'required',
            'document' => 'required|file',
        ]);

        if ($request->hasFile('document')) {
            $destinationPath = public_path('uploads/qualifications');

            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true); // recursive and permission set
            }

            $fileName = time() . '_' . $request->document->getClientOriginalName();
            $request->document->move($destinationPath, $fileName);
        } else {
            $fileName = null; // or handle no file case
        }

        // DB::table('book_details')->insert([
        //     'book_id' => $request->id,
        //     'title_page' => $request->title_page,
        //     'type_book' => $request->type_book,
        //     'publisher_isbn' => $request->publisher_isbn,
        //     'co_authors' => $request->co_authors,
        //     'main_author' => $request->main_author,
        //     'self_assessed' => $request->self_assessed,
        //     'proof' => $request->proof,
        //     'document' => $fileName,
        //     'user_id' => auth()->user()->id,
        //     'created_at' => now(),
        //     'updated_at' => now(),
        // ]);

        DB::table('publications_employee')
            ->where('id', $request->id)
            ->where('user_id', auth()->user()->id)
            ->update([
                'title_page' => $request->title_page,
                'type_book' => $request->type_book,
                'publisher_isbn' => $request->publisher_isbn,
                'co_authors' => $request->co_authors,
                'main_author' => $request->main_author,
                'self_assessed' => $request->self_assessed,
                'proof' => $request->proof,
                'document' => $fileName,
            ]);

        return response()->json(['message' => 'Book details added successfully.']);
    }

    // ResearchPapersStore
    public function ResearchPapersStore(Request $request)
    {
        // dd($request->all());

        $request->validate([
            'research_title_page' => 'required',
            'research_journal' => 'required',
            'research_issn_isbn' => 'required',
            'research_nass_rating' => 'required',
            'research_co_author' => 'required',
            'research_main_author' => 'required',
            'research_self_api' => 'required',
            'research_proof' => 'required',
            'research_document' => 'required|file',
        ]);

        if ($request->hasFile('research_document')) {
            $destinationPath = public_path('uploads/ResearchDocument');

            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true); // recursive and permission set
            }

            $fileName = time() . '_' . $request->research_document->getClientOriginalName();
            $request->research_document->move($destinationPath, $fileName);
        } else {
            $fileName = null; // or handle no file case
        }

        // DB::table('research_details')->insert([
        //     'research_id' => $request->id,
        //     'research_title_page' => $request->research_title_page,
        //     'research_journal' => $request->research_journal,
        //     'research_issn_isbn' => $request->research_issn_isbn,
        //     'research_nass_rating' => $request->research_nass_rating,
        //     'research_co_author' => $request->research_co_author,
        //     'research_main_author' => $request->research_main_author,
        //     'research_self_api' => $request->research_self_api,
        //     'research_proof' => $request->research_proof,
        //     'research_document' => $fileName,
        //     'user_id' => auth()->user()->id,
        //     'created_at' => now(),
        //     'updated_at' => now(),
        // ]);

        DB::table('publications_employee')
            ->where('id', $request->id)
            ->where('user_id', auth()->user()->id)
            ->update([
                'title_page' => $request->research_title_page,
                'journal' => $request->research_journal,
                'publisher_isbn' => $request->research_issn_isbn,
                'nass_rating' => $request->research_nass_rating,
                'co_authors' => $request->research_co_author,
                'main_author' => $request->research_main_author,
                'self_assessed' => $request->research_self_api,
                'proof' => $request->research_proof,
                'document' => $fileName,
            ]);

        return response()->json(['message' => 'Research Details added successfully.']);
    }



    // Patent.Patent
    public function Patent()
    {
        $patent_employee = DB::table('patent_employee')
            ->where('user_id', auth()->user()->id)
            ->get();

        return view('process.Patent', compact('patent_employee'));
    }

    public function PatentStore(Request $request)
    {

        // dd($request->all());

        $request->validate([
            'registration_agency' => 'required',
            'patent_no' => 'required|numeric',
            'title' => 'required',
            'document' => 'required|file',
        ]);

        if ($request->hasFile('document')) {
            $destinationPath = public_path('uploads/Patent');

            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true); // recursive and permission set
            }

            $fileName = time() . '_' . $request->document->getClientOriginalName();
            $request->document->move($destinationPath, $fileName);
        } else {
            $fileName = null; // or handle no file case
        }

        DB::table('patent_employee')->insert([
            'registration_agency' => $request->registration_agency,
            'patent_no' => $request->patent_no,
            'title' => $request->title,
            'document' => $fileName,
            'user_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->route('Patent.Patent')->with('success', 'Patent added successfully.');
    }

    public function Patentedit($id)
    {
        if (request()->ajax()) {
            $patent_employee = DB::table('patent_employee')
                ->where('id', $id)
                ->where('user_id', auth()->user()->id)
                ->first();

            return response()->json(['data' => $patent_employee]);
        }

        abort(404);
    }

    public function PatentUpdate(Request $request)
    {
        $request->validate([
            'registration_agency_edit' => 'required',
            'patent_no_edit' => 'required',
            'title_edit' => 'required',
            // remove document_edit from here
        ]);

        $patent = DB::table('patent_employee')
            ->where('id', $request->id)
            ->where('user_id', auth()->user()->id)
            ->first();

        if (!$patent) {
            return redirect()->back()->with('error', 'Patent not found.');
        }

        // File Handling
        if ($request->hasFile('document_edit')) {
            $destinationPath = public_path('uploads/Patent');

            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true);
            }

            $fileName = time() . '_' . $request->document_edit->getClientOriginalName();
            $request->document_edit->move($destinationPath, $fileName);
        } else {
            $fileName = $patent->document; // keep the existing file name
        }

        DB::table('patent_employee')
            ->where('id', $request->id)
            ->where('user_id', auth()->user()->id)
            ->update([
                'registration_agency' => $request->registration_agency_edit,
                'patent_no' => $request->patent_no_edit,
                'title' => $request->title_edit,
                'document' => $fileName,
            ]);

        return redirect()->back()->with('success', 'Patent updated successfully.');
    }
    public function PatentDestroy($id)
    {
        DB::beginTransaction();
        try {
            DB::table('patent_employee')->where('id', $id)->delete();
            DB::commit();
            return redirect()->route('Patent.Patent')->with('success', 'Patent deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->route('Patent.Patent')->with('error', 'Failed to delete Patent.');
        }
    }


    // ProfessionalSocieties
    public function ProfessionalSocieties()
    {
        $professionalsocieties_employee = DB::table('professionalsocieties_employee')
            ->where('user_id', auth()->user()->id)
            ->get();

        return view('process.ProfessionalSocieties', compact('professionalsocieties_employee'));
    }
    public function ProfessionalSocietiesStore(Request $request)
    {
        // dd($request->all());

        $request->validate([
            'name_membership' => 'required',
            'from_membership' => 'required',
            'to_membership' => 'required',
            'document' => 'required|file',
            'registration_agency' => 'required',
        ]);

        if ($request->hasFile('document')) {
            $destinationPath = public_path('uploads/ProfessionalSocieties');

            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true); // recursive and permission set
            }

            $fileName = time() . '_' . $request->document->getClientOriginalName();
            $request->document->move($destinationPath, $fileName);
        } else {
            $fileName = null; // or handle no file case
        }

        DB::table('professionalsocieties_employee')->insert([
            'name_membership' => $request->name_membership,
            'from_membership' => $request->from_membership,
            'to_membership' => $request->to_membership,
            'document' => $fileName,
            'registration_agency' => $request->registration_agency,
            'user_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->route('Societie.Societies')->with('success', 'Professional Societies added successfully.');
    }

    public function ProfessionalSocietiesedit($id)
    {
        if (request()->ajax()) {
            $ProfessionalSocieties_employee = DB::table('professionalsocieties_employee')
                ->where('id', $id)
                ->where('user_id', auth()->user()->id)
                ->first();

            return response()->json(['data' => $ProfessionalSocieties_employee]);
        }

        abort(404);
    }

    public function ProfessionalSocietiesUpdate(Request $request)
    {

        // dd($request->all());

        $request->validate([
            'name_membership_edit' => 'required',
            'registration_agency_edit' => 'required',
            'from_membership_edit' => 'required',
            'to_membership_edit' => 'required',
            // remove document_edit from here
        ]);

        $ProfessionalSocieties_employee = DB::table('professionalsocieties_employee')
            ->where('id', $request->id)
            ->where('user_id', auth()->user()->id)
            ->first();

        if (!$ProfessionalSocieties_employee) {
            return redirect()->back()->with('error', 'Professional Societies not found.');
        }

        // File Handling
        if ($request->hasFile('document_edit')) {
            $destinationPath = public_path('uploads/ProfessionalSocieties');

            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true);
            }

            $fileName = time() . '_' . $request->document_edit->getClientOriginalName();
            $request->document_edit->move($destinationPath, $fileName);
        } else {
            $fileName = $ProfessionalSocieties_employee->document; // keep the existing file name
        }

        DB::table('professionalsocieties_employee')
            ->where('id', $request->id)
            ->where('user_id', auth()->user()->id)
            ->update([
                'name_membership' => $request->name_membership_edit,
                'registration_agency' => $request->registration_agency_edit,
                'from_membership' => $request->from_membership_edit,
                'to_membership' => $request->to_membership_edit,
                'document' => $fileName,
            ]);

        return redirect()->back()->with('success', 'Professional Societies updated successfully.');
    }

    public function ProfessionalSocietiesDestroy($id)
    {
        DB::beginTransaction();
        try {
            DB::table('professionalsocieties_employee')->where('id', $id)->delete();
            DB::commit();
            return redirect()->route('Societie.Societies')->with('success', 'Professional Societies deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->route('Societie.Societies')->with('error', 'Failed to delete Professional Societies.');
        }
    }


    // Professional Experience (Previous Service Details)
    public function ProfessionalExperience()
    {
        $employee_work_experience = EmployeeWorkExperience::where('employee_id', auth()->user()->id)
            ->orderBy('id', 'desc')
            ->get();

        return view('process.ProfessionalExperience', compact('employee_work_experience'));
    }

    public function ProfessionalExperienceStore(Request $request)
    {
        $request->validate([
            'institute_name' => 'required|string|max:191',
            'designation' => 'required|string|max:191',
            'status' => 'required',
            'post' => 'required',
            'emp_group' => 'required',
            'scalecat' => 'required',
            'current_pay_scale' => 'required|string|max:191',
            'mode_entry' => 'required',
            'from_date' => 'required',
        ]);

        try {
            DB::beginTransaction();

            $data = [
                'employee_id' => auth()->user()->id,
                'institute_name' => $request->institute_name,
                'designation' => $request->designation,
                'status' => $request->status,
                'post' => $request->post,
                'emp_group' => $request->emp_group,
                'scalecat' => $request->scalecat,
                'current_pay_scale' => $request->current_pay_scale,
                'mode_entry' => $request->mode_entry,
                'from_year' => $request->from_date,
                'to_year' => $request->to_date,
                'promotion' => $request->promotion,
                'promotion_date' => $request->promotion_date,
                'basic_pay' => $request->basic_pay,
                'place' => $request->place,
                'description' => $request->description,
                'for_approval' => 1,
                'approval_status' => (auth()->user()->role_users_id == 1) ? 1 : 2,
            ];

            EmployeeWorkExperience::create($data);

            DB::commit();

            if ($request->ajax()) {
                return response()->json(['success' => 'Previous service details added successfully.']);
            }
            return redirect()->route('Professional.Experience')->with('success', 'Previous service details added successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            if ($request->ajax()) {
                return response()->json(['error' => 'Failed to add previous service details: ' . $e->getMessage()], 500);
            }
            return redirect()->route('Professional.Experience')->with('error', 'Failed to add previous service details.');
        }
    }

    public function ProfessionalExperienceEdit($id)
    {
        $experience = EmployeeWorkExperience::where('employee_id', auth()->user()->id)->findOrFail($id);

        return response()->json([
            'data' => [
                'id' => $experience->id,
                'institute_name' => $experience->institute_name,
                'designation' => $experience->designation,
                'status' => $experience->status,
                'post' => $experience->post,
                'emp_group' => $experience->emp_group,
                'scalecat' => $experience->scalecat,
                'current_pay_scale' => $experience->current_pay_scale,
                'mode_entry' => $experience->mode_entry,
                'from_date' => $experience->getRawOriginal('from_year') ?? $experience->from_year,
                'to_date' => $experience->getRawOriginal('to_year') ?? $experience->to_year,
                'promotion' => $experience->promotion,
                'promotion_date' => $experience->promotion_date,
                'basic_pay' => $experience->basic_pay,
                'place' => $experience->place,
                'description' => $experience->description,
            ]
        ]);
    }

    public function ProfessionalExperienceUpdate(Request $request)
    {
        $id = $request->hidden_id;
        $request->validate([
            'hidden_id' => 'required',
            'institute_name' => 'required|string|max:191',
            'designation' => 'required|string|max:191',
            'status' => 'required',
            'post' => 'required',
            'emp_group' => 'required',
            'scalecat' => 'required',
            'current_pay_scale' => 'required|string|max:191',
            'mode_entry' => 'required',
            'from_date' => 'required',
        ]);

        try {
            DB::beginTransaction();

            $experience = EmployeeWorkExperience::where('employee_id', auth()->user()->id)->findOrFail($id);

            $data = [
                'institute_name' => $request->institute_name,
                'designation' => $request->designation,
                'status' => $request->status,
                'post' => $request->post,
                'emp_group' => $request->emp_group,
                'scalecat' => $request->scalecat,
                'current_pay_scale' => $request->current_pay_scale,
                'mode_entry' => $request->mode_entry,
                'from_year' => $request->from_date,
                'to_year' => $request->to_date,
                'promotion' => $request->promotion,
                'promotion_date' => $request->promotion_date,
                'basic_pay' => $request->basic_pay,
                'place' => $request->place,
                'description' => $request->description,
                'for_approval' => 1,
                'approval_status' => (auth()->user()->role_users_id == 1) ? 1 : 2,
            ];

            $experience->update($data);

            DB::commit();

            if ($request->ajax()) {
                return response()->json(['success' => 'Previous service details updated successfully.']);
            }
            return redirect()->route('Professional.Experience')->with('success', 'Previous service details updated successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            if ($request->ajax()) {
                return response()->json(['error' => 'Failed to update previous service details: ' . $e->getMessage()], 500);
            }
            return redirect()->route('Professional.Experience')->with('error', 'Failed to update previous service details.');
        }
    }

    public function ProfessionalExperienceDestroy($id)
    {
        try {
            DB::beginTransaction();

            $experience = EmployeeWorkExperience::where('employee_id', auth()->user()->id)->findOrFail($id);
            $experience->delete();

            DB::commit();

            if (request()->ajax()) {
                return response()->json(['success' => 'Previous service details deleted successfully.']);
            }
            return redirect()->route('Professional.Experience')->with('success', 'Previous service details deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            if (request()->ajax()) {
                return response()->json(['error' => 'Failed to delete previous service details.'], 500);
            }
            return redirect()->route('Professional.Experience')->with('error', 'Failed to delete previous service details.');
        }
    }
}
