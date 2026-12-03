<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProfessionalDevelopmentController extends Controller
{
    public function ProfessionalDevelopment()
    {
        $professionaldevelopment = DB::table('professionaldevelopment')
            ->where('employee_id', auth()->user()->id)
            ->get();

        return view('professional_development.professional_development_activities', compact('professionaldevelopment'));
    }

    public function ProfessionalDevelopmentStore(Request $request)
    {
        // dd($request->all());

        $request->validate([
            'type_of_activity' => 'required',
            'time_zone' => 'required',
            'self_assessed_aPI_score' => 'required',
            'document' => 'required|file',
            'type_of_sub_activity'
        ]);



        if ($request->hasFile('document')) {
            $destinationPath = public_path('uploads/ProfessionalDevelopment');

            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true); // recursive and permission set
            }

            $fileName = time() . '_' . $request->document->getClientOriginalName();
            $request->document->move($destinationPath, $fileName);
        } else {
            $fileName = null; // or handle no file case
        }

        DB::table('professionaldevelopment')->insert([
            'type_of_activity' => $request->type_of_activity,
            'time_zone' => $request->time_zone,
            'self_assessed_api_score' => $request->self_assessed_aPI_score,
            'type_of_sub_activity' => $request->type_of_sub_activity,
            'document' => $fileName,
            'employee_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('ProfessionalDevelopment.Professional')->with('success', 'Professional Development Activities added successfully.');
    }

    public function ProfessionalDevelopmentedit($id)
    {

        if (request()->ajax()) {
            $professionaldevelopment = DB::table('professionaldevelopment')
                ->where('id', $id)
                ->where('employee_id', auth()->user()->id)
                ->first();

            return response()->json(['data' => $professionaldevelopment]);
        }

        abort(404);
    }

    public function ProfessionalDevelopmentUpdate(Request $request)
    {
        // dd($request->all());

        $request->validate([
            'id' => 'required|integer',
            'type_of_activity_edit' => 'required',
            'time_zone_edit' => 'required',
            'self_assessed_aPI_score_edit' => 'required'
            // document is optional on update
        ]);

        $professionaldevelopment = DB::table('professionaldevelopment')
            ->where('id', $request->id)
            ->where('employee_id', auth()->user()->id)
            ->first();

        if (!$professionaldevelopment) {
            return redirect()->back()->with('error', 'Professional Development not found.');
        }

        // File Handling
        $fileName = $professionaldevelopment->document;
        if ($request->hasFile('document')) {
            $destinationPath = public_path('uploads/ProfessionalDevelopment');
            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true);
            }

            $fileName = time() . '_' . $request->file('document')->getClientOriginalName();
            $request->file('document')->move($destinationPath, $fileName);
        }

        DB::table('professionaldevelopment')
            ->where('id', $request->id)
            ->where('employee_id', auth()->user()->id)
            ->update([
                'type_of_activity' => $request->type_of_activity_edit,
                'type_of_sub_activity' => $request->type_of_sub_activity_edit,
                'time_zone' => $request->time_zone_edit,
                'self_assessed_api_score' => $request->self_assessed_aPI_score_edit,
                'document' => $fileName,
            ]);

        return redirect()->back()->with('success', 'Professional Development updated successfully.');
    }


    public function ProfessionalDevelopmentDestroy($id)
    {
        DB::beginTransaction();
        try {
            DB::table('professionaldevelopment')->where('id', $id)->delete();
            DB::commit();
            return redirect()->route('ProfessionalDevelopment.Professional')->with('success', 'Professional Development deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();
            return redirect()->route('ProfessionalDevelopment.Professional')->with('error', 'Failed to delete Patent.');
        }
    }
}
