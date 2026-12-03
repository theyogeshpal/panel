<?php

namespace App\Http\Controllers;

use App\Models\Hobbies;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class HobbiesController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */

    public function index()
    {

        if (request()->ajax()) {
            return datatables()->of(Hobbies::where('employee_id',auth()->user()->id)->get())
                ->setRowId(function ($hobbies) {
                    return $hobbies->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->role_users_id == 2) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->role_users_id == 2) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.hobbies.index');
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\Response
     */
    public function store(Request $request)
    {
        $logged_user = auth()->user();
        if (auth()->user()->role_users_id == 2) {
            $validator = Validator::make(
                $request->only('name'),
                [
                    'name' => 'required|unique:hobbies,name',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            
            $data = [];

            $data['name'] = $request->name;
            $data['employee_id'] =auth()->user()->id;
            
            Hobbies::create($data);

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return response()->json(['success' => __('You are not authorized')]);

    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function edit($id)
    {
        if (request()->ajax()) {
            $data = Hobbies::findOrFail($id);
            return response()->json([
                'data' => $data,
            ]);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();

        if (auth()->user()->role_users_id == 2) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only('name'),
                [
                    'name' => 'required|unique:hobbies,name,' . $id,
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];
            $data['name'] = $request->name;
            $data['employee_id'] =auth()->user()->id;

            Hobbies::whereId($id)->update($data);

            return response()->json(['success' => __('Data is successfully updated')]);
        } else {
            return response()->json(['success' => __('You are not authorized')]);
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if (auth()->user()->role_users_id == 2) {
            Hobbies::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);

        }
        return response()->json(['success' => __('You are not authorized')]);
    }

    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if (auth()->user()->role_users_id == 2) {

            $hobbies_id = $request['hobbiesIdArray'];
            $hobbies = Hobbies::whereIntegerInRaw('id', $hobbies_id);
            if ($hobbies->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => __('Hobbies')])]);
            } else {
                return response()->json(['error' => 'Error selected Hobbies can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }
}
