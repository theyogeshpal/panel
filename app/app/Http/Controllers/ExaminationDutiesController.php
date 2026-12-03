<?php

namespace App\Http\Controllers;

use App\Models\Lectures;
use App\Models\Examination;
use App\Models\Innovative;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;


class ExaminationDutiesController extends Controller
{

    // Lectures
    public function Lectures()
    {
        $lectures = DB::table('lectures')
            ->where('employee_id', auth()->user()->id)
            ->get();

        // dd($lectures);

        return view('evaluation_activities.lectures', compact('lectures'));
    }
    public function LecturesStore(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('store-project')) {
            $validator = Validator::make($request->all(), [
                'course_paper' => 'required',
                'levels' => 'required',
                'hours_per_week' => 'required',
                'classes_taken' => 'required',
                'actual_score' => 'required',
                'document' => 'required|file',
            ]);

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $employee = \App\Models\Employee::find(auth()->user()->id);

            if (!$employee) {
                dd('Employee record not found for user_id: ' . auth()->user()->id);
            }

            $data = $request->only([
                'course_paper',
                'levels',
                'hours_per_week',
                'classes_taken',
                'actual_score',
                'other'
            ]);

            $data['employee_id'] = $employee->id;

            // Handle file upload
            if ($request->hasFile('document')) {
                $destinationPath = public_path('uploads/lectures');

                if (!file_exists($destinationPath)) {
                    mkdir($destinationPath, 0755, true);
                }

                $fileName = time() . '_' . $request->document->getClientOriginalName();
                $request->document->move($destinationPath, $fileName);

                $data['document'] = $fileName;
            } else {
                $data['document'] = null;
            }

            // Save to DB
            Lectures::create($data);

            return redirect()->route('Lectures.Lectures')->with('success', 'Lectures added successfully.');
        }

        return response()->json(['error' => 'Unauthorized'], 403);
    }
    public function Lecturesedit($id)
    {
        if (request()->ajax()) {
            $lectures = DB::table('lectures')
                ->where('id', $id)
                ->where('employee_id', auth()->user()->id)
                ->first();

            return response()->json(['data' => $lectures]);
        }

        abort(404);
    }
    public function LecturesUpdate(Request $request)
    {
        // dd($request->all());

        $request->validate([
            'id' => 'required|integer',
            'course_paper_edit' => 'required|string',
            'levels_edit' => 'required|string',
            'hours_per_week_edit' => 'required',
            'classes_taken_edit' => 'required',
            'actual_score_edit' => 'required|string',
            // document is optional on update
        ]);

        $lectures = DB::table('lectures')
            ->where('id', $request->id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$lectures) {
            return redirect()->back()->with('error', 'Lecture not found.');
        }

        // File Handling
        $fileName = $lectures->document;
        if ($request->hasFile('document')) {
            $destinationPath = public_path('uploads/lectures');
            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true);
            }

            $fileName = time() . '_' . $request->file('document')->getClientOriginalName();
            $request->file('document')->move($destinationPath, $fileName);
        }

        DB::table('lectures')
            ->where('id', $request->id)
            ->where('employee_id', auth()->user()->id)
            ->update([
                'course_paper' => $request->course_paper_edit,
                'levels' => $request->levels_edit,
                'hours_per_week' => $request->hours_per_week_edit,
                'classes_taken' => $request->classes_taken_edit,
                'actual_score' => $request->actual_score_edit,
                'other' => $request->other_edit,
                'document' => $fileName,
            ]);

        return redirect()->back()->with('success', 'lectures updated successfully.');
    }

    public function LecturesDestroy($id)
    {
        DB::beginTransaction();
        try {
            DB::table('lectures')->where('id', $id)->delete();
            DB::commit();
            return redirect()->route('Lectures.Lectures')->with('success', 'Lectures deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->route('Lectures.Lectures')->with('error', 'Failed to delete Patent.');
        }
    }

    // Examination
    public function index()
    {
        $examination = DB::table('examination')
            ->where('employee_id', auth()->user()->id)
            ->get();

        return view('evaluation_activities.examinationduties', compact('examination'));
    }
    public function ExaminationStore(Request $request)
    {
        // dd($request->all());

        $logged_user = auth()->user();

        if ($logged_user->can('store-project')) {
            $validator = Validator::make($request->all(), [
                'course_paper' => 'required',
                'nature_of_duty' => 'required',
                'duty_performed' => 'required',
                'actual_score' => 'required',
                'document' => 'required|file',
            ]);

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $employee = \App\Models\Employee::find(auth()->user()->id);

            if (!$employee) {
                dd('Employee record not found for user_id: ' . auth()->user()->id);
            }

            $data = $request->only([
                'course_paper',
                'nature_of_duty',
                'duty_performed',
                'actual_score',
                'other'
            ]);

            $data['employee_id'] = $employee->id;

            // Handle file upload
            if ($request->hasFile('document')) {
                $destinationPath = public_path('uploads/Examination');

                if (!file_exists($destinationPath)) {
                    mkdir($destinationPath, 0755, true);
                }

                $fileName = time() . '_' . $request->document->getClientOriginalName();
                $request->document->move($destinationPath, $fileName);

                $data['document'] = $fileName;
            } else {
                $data['document'] = null;
            }

            // Save to DB
            Examination::create($data);

            return redirect()->route('Examination.Examination.index')->with('success', 'Lectures added successfully.');
        }

        return response()->json(['error' => 'Unauthorized'], 403);
    }

    public function Examinationedit($id)
    {
        if (request()->ajax()) {
            $examination = DB::table('examination')
                ->where('id', $id)
                ->where('employee_id', auth()->user()->id)
                ->first();

            return response()->json(['data' => $examination]);
        }

        abort(404);
    }
    public function ExaminationUpdate(Request $request)
    {
        // dd($request->all());

        $request->validate([
            'id' => 'required|integer',
            'course_paper_edit' => 'required|string',
            'nature_of_duty_edit' => 'required|string',
            'duty_performed_edit' => 'required',
            'actual_score_edit' => 'required',
            // document is optional on update
        ]);

        $examination = DB::table('examination')
            ->where('id', $request->id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$examination) {
            return redirect()->back()->with('error', 'Lecture not found.');
        }

        // File Handling
        $fileName = $examination->document;
        if ($request->hasFile('document')) {
            $destinationPath = public_path('uploads/Examination');
            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true);
            }

            $fileName = time() . '_' . $request->file('document')->getClientOriginalName();
            $request->file('document')->move($destinationPath, $fileName);
        }

        DB::table('examination')
            ->where('id', $request->id)
            ->where('employee_id', auth()->user()->id)
            ->update([
                'course_paper' => $request->course_paper_edit,
                'nature_of_duty' => $request->nature_of_duty_edit,
                'duty_performed' => $request->duty_performed_edit,
                'actual_score' => $request->actual_score_edit,
                'other' => $request->other_edit,
                'document' => $fileName,
            ]);

        return redirect()->back()->with('success', 'Examination updated successfully.');
    }

    public function ExaminationDestroy($id)
    {
        DB::beginTransaction();
        try {
            DB::table('examination')->where('id', $id)->delete();
            DB::commit();
            return redirect()->route('Examination.Examination.index')->with('success', 'Examination deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->route('Examination.Examination.index')->with('error', 'Failed to delete Patent.');
        }
    }


    // Innovative
    public function Innovative()
    {
        $innovative = DB::table('innovative')
            ->where('employee_id', auth()->user()->id)
            ->get();

        return view('evaluation_activities.Innovative', compact('innovative'));
    }

    public function InnovativeStore(Request $request)
    {
        // dd($request->all());

        $logged_user = auth()->user();

        if ($logged_user->can('store-project')) {
            $validator = Validator::make($request->all(), [
                'course_paper' => 'required',
                'reading_instructional' => 'required',
                'participatory_and_innovative' => 'required',
                'actual_score' => 'required',
                'document' => 'required|file',
            ]);

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $employee = \App\Models\Employee::find(auth()->user()->id);

            if (!$employee) {
                dd('Employee record not found for user_id: ' . auth()->user()->id);
            }

            $data = $request->only([
                'course_paper',
                'reading_instructional',
                'participatory_and_innovative',
                'actual_score',
                'other'
            ]);

            $data['employee_id'] = $employee->id;

            // Handle file upload
            if ($request->hasFile('document')) {
                $destinationPath = public_path('uploads/Innovative');

                if (!file_exists($destinationPath)) {
                    mkdir($destinationPath, 0755, true);
                }

                $fileName = time() . '_' . $request->document->getClientOriginalName();
                $request->document->move($destinationPath, $fileName);

                $data['document'] = $fileName;
            } else {
                $data['document'] = null;
            }

            // Save to DB
            Innovative::create($data);

            return redirect()->route('Innovative.Innovative')->with('success', 'Innovative added successfully.');
        }

        return response()->json(['error' => 'Unauthorized'], 403);
    }

    public function Innovativeedit($id)
    {
        if (request()->ajax()) {
            $innovative = DB::table('innovative')
                ->where('id', $id)
                ->where('employee_id', auth()->user()->id)
                ->first();

            return response()->json(['data' => $innovative]);
        }

        abort(404);
    }

    public function InnovativeUpdate(Request $request)
    {
        // dd($request->all());

        $request->validate([
            'id' => 'required|integer',
            'course_paper_edit' => 'required|string',
            'reading_instructional_edit' => 'required|string',
            'participatory_and_innovative_edit' => 'required',
            'actual_score_edit' => 'required',
            // document is optional on update
        ]);

        $innovative = DB::table('innovative')
            ->where('id', $request->id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$innovative) {
            return redirect()->back()->with('error', 'Lecture not found.');
        }

        // File Handling
        $fileName = $innovative->document;
        if ($request->hasFile('document')) {
            $destinationPath = public_path('uploads/Innovative');
            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true);
            }

            $fileName = time() . '_' . $request->file('document')->getClientOriginalName();
            $request->file('document')->move($destinationPath, $fileName);
        }

        DB::table('innovative')
            ->where('id', $request->id)
            ->where('employee_id', auth()->user()->id)
            ->update([
                'course_paper' => $request->course_paper_edit,
                'reading_instructional' => $request->reading_instructional_edit,
                'participatory_and_innovative' => $request->participatory_and_innovative_edit,
                'actual_score' => $request->actual_score_edit,
                'other' => $request->other_edit,
                'document' => $fileName,
            ]);

        return redirect()->back()->with('success', 'Innovative updated successfully.');
    }


    public function InnovativeDestroy($id)
    {
        DB::beginTransaction();
        try {
            DB::table('innovative')->where('id', $id)->delete();
            DB::commit();
            return redirect()->route('Innovative.Innovative')->with('success', 'Innovative deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->route('Innovative.Innovative')->with('error', 'Failed to delete Patent.');
        }
    }
}
