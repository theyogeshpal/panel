<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\SalaryCollegeDonation;
use App\Models\Employee;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class SalaryCollegeDonationController extends Controller
{
    // public function show(Employee $employee)
    // {
    //     // dd($employee); // Will show id, name, college_id etc.

    //     $logged_user = auth()->user();

    //     if ($logged_user->can('view-details-employee')) {
    //         if (request()->ajax()) {
    //             $data = SalaryCollegeDonation::select(
    //                 'college_donation.*',
    //                 'donation.name as college_tittle'
    //             )
    //             ->leftJoin('donation', 'college_donation.college_tittle', '=', 'donation.id')
    //             ->where('college_donation.employee_id', $employee->id)
    //             ->orderByRaw('DATE_FORMAT(first_date, "%y-%m")')
    //             ->get();

    //             $collegeName = DB::table('colleges')
    //             ->where('id', $employee->college_id)
    //             ->value('name'); // only get the name column

    //             // dd($collegeName);

    //             return datatables()->of($data)
    //                 ->setRowId(fn($donation) => $donation->id)
    //                 ->addColumn('action', function ($data) {
    //                     if (auth()->user()->can('modify-details-employee')) {
    //                         $btn  = '<button type="button" name="edit" id="' . $data->id . '" class="donation_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
    //                         $btn .= '&nbsp;&nbsp;';
    //                         $btn .= '<button type="button" name="delete" id="' . $data->id . '" class="donation_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
    //                         return $btn;
    //                     }
    //                     return '';
    //                 })
    //                 ->rawColumns(['action'])
    //                 ->make(true);
    //         }

    //         return view('employee.salary.college_donation.index', compact('employee','collegeName'));
    //     }

    //     return response()->json(['success' => __('You are not authorized')]);
    // }


    public function show(Employee $employee)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('view-details-employee') || auth()->user()->role_users_id == 3) {
            if (request()->ajax()) {

                $data = SalaryCollegeDonation::from('salary_college_donations as scd')
                    ->select(
                        'scd.id',
                        'scd.college_donation_type',
                        'scd.college_donation_amount',
                        'cd.college_tittle as college_donation_title'
                    )
                    ->leftJoin('college_donation as cd', 'scd.college_donation_title', '=', 'cd.id')
                    ->where('scd.employee_id', $employee->id)
                    ->orderByRaw('DATE_FORMAT(scd.created_at, "%y-%m")') // use existing column
                    ->get();

                return datatables()->of($data)
                    ->setRowId(fn($row) => $row->id)
                    ->addColumn('action', function ($row) {
                        if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
                            $btn  = '<button type="button" name="edit" id="' . $row->id . '" class="salary_college_donation_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                            $btn .= '&nbsp;&nbsp;';
                            // $btn .= '<button type="button" name="delete" id="' . $row->id . '" class="salary_college_donation_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                            return $btn;
                        }
                        return '';
                    })
                    ->rawColumns(['action'])
                    ->make(true);
            }

            $collegeName = DB::table('colleges')->where('id', $employee->college_id)->value('name');
            return view('employee.salary.college_donation.index', compact('employee', 'collegeName'));
        }

        return response()->json(['success' => __('You are not authorized')]);
    }



    public function store(Request $request, Employee $employee)
    {
        if (auth()->user()->can('store-details-employee') || auth()->user()->role_users_id == 3) {
            $validator = Validator::make(
                $request->only(
                    'college_donation_title',
                    'college_donation_amount',
                    'college_donation_type',
                ),
                [
                    'college_donation_title' => 'required',
                    'college_donation_amount' => 'required|numeric',
                    'college_donation_type' => 'required',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $first_date = date('Y-m-d', strtotime('first day of ' . $request->month_year));

            $data = [];
            $data['college_donation_title'] = $request->college_donation_title;
            $data['employee_id'] = $employee->id;
            $data['college_donation_amount'] = $request->college_donation_amount;
            $data['college_donation_type'] = $request->college_donation_type;


            SalaryCollegeDonation::create($data);

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function edit($id)
    {
        if (request()->ajax()) {
            $data = SalaryCollegeDonation::findOrFail($id);
            return response()->json(['data' => $data]);
        }
    }


    public function update(Request $request)
    {
        if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only(
                    'college_donation_title',
                    'college_donation_amount',
                    'college_donation_type',
                ),
                [
                    'college_donation_title' => 'required',
                    'college_donation_amount' => 'required|numeric',
                    'college_donation_type' => 'required',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $data = [];
            $data['college_donation_title'] = $request->college_donation_title;
            $data['college_donation_amount'] = $request->college_donation_amount;
            $data['college_donation_type'] = $request->college_donation_type;

            SalaryCollegeDonation::whereId($id)->update($data);

            return response()->json(['success' => __('Data is successfully updated')]);
        }
        return response()->json(['success' => __('You are not authorized')]);
    }



    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function destroy($id)
    {
        if (auth()->user()->can('modify-details-employee') || auth()->user()->role_users_id == 3) {

            SalaryCollegeDonation::whereId($id)->delete();

            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }
}
